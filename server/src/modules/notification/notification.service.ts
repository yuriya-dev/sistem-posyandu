import prisma from '../../shared/config/prisma';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'DANGER' | 'WARNING' | 'SUCCESS' | 'INFO';
  createdAt: string;
  isRead: boolean;
  category: 'balita' | 'lansia' | 'system';
}

function formatTanggalSingkat(date: Date): string {
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const notificationService = {
  /**
   * Sync and retrieve notifications from Database for a specific Posyandu
   * Optimized with parallel Promise.all queries, in-memory Set dedup, and batch createMany/deleteMany.
   */
  async getNotifications(posyanduId: string): Promise<{
    notifications: AppNotification[];
    unreadCount: number;
  }> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [posyandu, alertBalita, alertLansia, activePeriode, existingNotifs] = await Promise.all([
      prisma.posyandu.findUnique({
        where: { id: posyanduId },
        select: { nama: true },
      }),
      prisma.pemeriksaanBalita.findMany({
        where: {
          balita: { posyanduId },
          OR: [
            { statusBbU: { in: ['SK', 'K'] } },
            { statusTbU: { in: ['SP', 'P'] } },
            { statusBbTb: { in: ['SK', 'K', 'G'] } },
          ],
        },
        take: 20,
        orderBy: { tanggalPeriksa: 'desc' },
        include: {
          balita: {
            select: { id: true, nama: true, namaIbu: true },
          },
        },
      }),
      prisma.pemeriksaanLansia.findMany({
        where: {
          lansia: { posyanduId },
          OR: [
            { tekananDarahSistol: { gte: 140 } },
            { tekananDarahDiastol: { gte: 90 } },
            { gulaDarahSewaktu: { gte: 200 } },
          ],
        },
        take: 20,
        orderBy: { tanggalPeriksa: 'desc' },
        include: {
          lansia: {
            select: { id: true, nama: true, rtRw: true },
          },
        },
      }),
      prisma.periodePelayanan.findFirst({
        where: { posyanduId, status: 'AKTIF' },
        orderBy: { tanggal: 'desc' },
      }),
      prisma.notification.findMany({
        where: { posyanduId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    if (!posyandu) {
      return { notifications: [], unreadCount: 0 };
    }

    const isLegacySystemNotif = (n: { title: string; message: string }) =>
      n.title.startsWith('Terhubung ke ') || n.message.includes('PostgreSQL');

    const activeExistingNotifs = existingNotifs.filter(
      (n) => n.createdAt >= sevenDaysAgo && !isLegacySystemNotif(n)
    );
    const existingTitles = new Set(activeExistingNotifs.map((n) => n.title));
    const hasExpiredOrLegacy = existingNotifs.some(
      (n) => n.createdAt < sevenDaysAgo || isLegacySystemNotif(n)
    );

    const toCreate: Array<{
      posyanduId: string;
      title: string;
      message: string;
      type: string;
      category: string;
    }> = [];

    // 1. Sync Balita Peringatan Gizi / Tumbuh Kembang (maks 5 balita unik terbaru)
    const seenBalitaIds = new Set<string>();
    for (const pem of alertBalita) {
      if (!pem.balita || seenBalitaIds.has(pem.balita.id)) continue;
      seenBalitaIds.add(pem.balita.id);
      if (seenBalitaIds.size > 5) break;

      const title = `Tindak Lanjut Balita: ${pem.balita.nama}`;
      if (existingTitles.has(title)) continue;
      existingTitles.add(title);

      const issues: string[] = [];
      if (pem.statusBbU === 'SK' || pem.statusBbU === 'K') {
        issues.push(`BB/U: ${pem.statusBbU === 'SK' ? 'Sangat Kurang' : 'Kurang'}`);
      }
      if (pem.statusTbU === 'SP' || pem.statusTbU === 'P') {
        issues.push(`TB/U: ${pem.statusTbU === 'SP' ? 'Sangat Pendek (Stunting)' : 'Pendek'}`);
      }
      if (pem.statusBbTb === 'SK' || pem.statusBbTb === 'K' || pem.statusBbTb === 'G') {
        const labelBbTb =
          pem.statusBbTb === 'SK'
            ? 'Gizi Buruk (Sangat Kurus)'
            : pem.statusBbTb === 'K'
              ? 'Gizi Kurang (Kurus)'
              : 'Gizi Lebih (Gemuk)';
        issues.push(`BB/TB: ${labelBbTb}`);
      }

      toCreate.push({
        posyanduId,
        title,
        message: `Usia ${pem.usiaBulan} bln (Ibu ${pem.balita.namaIbu || '-'}), periksa ${formatTanggalSingkat(pem.tanggalPeriksa)}. Status: ${issues.join(', ')}. Perlu tindak lanjut gizi.`,
        type: 'DANGER',
        category: 'balita',
      });
    }

    // 2. Sync Lansia Peringatan Kesehatan (maks 5 lansia unik terbaru)
    const seenLansiaIds = new Set<string>();
    for (const pem of alertLansia) {
      if (!pem.lansia || seenLansiaIds.has(pem.lansia.id)) continue;
      seenLansiaIds.add(pem.lansia.id);
      if (seenLansiaIds.size > 5) break;

      const title = `Tindak Lanjut Lansia: ${pem.lansia.nama}`;
      if (existingTitles.has(title)) continue;
      existingTitles.add(title);

      const issues: string[] = [];
      if (pem.tekananDarahSistol >= 140 || pem.tekananDarahDiastol >= 90) {
        issues.push(`TD: ${pem.tekananDarahSistol}/${pem.tekananDarahDiastol} mmHg (Hipertensi)`);
      }
      if (pem.gulaDarahSewaktu && Number(pem.gulaDarahSewaktu) >= 200) {
        issues.push(`Gula Darah: ${pem.gulaDarahSewaktu} mg/dL (Tinggi)`);
      }

      toCreate.push({
        posyanduId,
        title,
        message: `RT/RW ${pem.lansia.rtRw || '-'}, periksa ${formatTanggalSingkat(pem.tanggalPeriksa)}. Hasil: ${issues.join(' | ')}. Perlu rujukan/konsultasi.`,
        type: 'WARNING',
        category: 'lansia',
      });
    }

    // 3. Check Periode Pelayanan & Month Change Notification
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const monthNames = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const currentMonthName = monthNames[currentMonth - 1];

    if (!activePeriode || activePeriode.bulan !== currentMonth || activePeriode.tahun !== currentYear) {
      const monthTitle = `Pergantian Bulan: Kelola Periode ${currentMonthName} ${currentYear}`;
      if (!existingTitles.has(monthTitle)) {
        existingTitles.add(monthTitle);
        toCreate.push({
          posyanduId,
          title: monthTitle,
          message: `Telah memasuki bulan ${currentMonthName} ${currentYear}. Harap buka atau kelola Periode Pelayanan Posyandu untuk bulan ini.`,
          type: 'WARNING',
          category: 'system',
        });
      }
    }

    // 4. Execute deleteMany & createMany in parallel only if needed
    const mutations: Promise<unknown>[] = [];
    if (hasExpiredOrLegacy) {
      mutations.push(
        prisma.notification.deleteMany({
          where: {
            posyanduId,
            OR: [
              { createdAt: { lt: sevenDaysAgo } },
              { title: { startsWith: 'Terhubung ke ' } },
              { message: { contains: 'PostgreSQL' } },
            ],
          },
        })
      );
    }
    if (toCreate.length > 0) {
      mutations.push(prisma.notification.createMany({ data: toCreate }));
    }

    let finalRows = activeExistingNotifs;
    if (mutations.length > 0) {
      await Promise.all(mutations);
      finalRows = await prisma.notification.findMany({
        where: { posyanduId, createdAt: { gte: sevenDaysAgo } },
        orderBy: { createdAt: 'desc' },
      });
    }

    const notifications: AppNotification[] = finalRows.slice(0, 30).map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type as 'DANGER' | 'WARNING' | 'SUCCESS' | 'INFO',
      createdAt: n.createdAt.toISOString(),
      isRead: n.isRead,
      category: n.category as 'balita' | 'lansia' | 'system',
    }));
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return { notifications, unreadCount };
  },

  /**
   * Create a new notification directly into DB
   */
  async createNotification(data: {
    posyanduId: string;
    title: string;
    message: string;
    type?: 'DANGER' | 'WARNING' | 'SUCCESS' | 'INFO';
    category?: 'balita' | 'lansia' | 'system';
  }) {
    return prisma.notification.create({
      data: {
        posyanduId: data.posyanduId,
        title: data.title,
        message: data.message,
        type: data.type || 'INFO',
        category: data.category || 'system',
      },
    });
  },

  /**
   * Delete a single notification
   */
  async deleteNotification(posyanduId: string, notificationId: string): Promise<void> {
    await prisma.notification.deleteMany({
      where: { posyanduId, id: notificationId },
    });
  },

  /**
   * Mark notifications as read in Database
   */
  async markAllAsRead(posyanduId: string, notificationIds: string[]): Promise<void> {
    if (notificationIds.length === 0) {
      await prisma.notification.updateMany({
        where: { posyanduId, isRead: false },
        data: { isRead: true },
      });
    } else {
      await prisma.notification.updateMany({
        where: { posyanduId, id: { in: notificationIds } },
        data: { isRead: true },
      });
    }
  },
};
