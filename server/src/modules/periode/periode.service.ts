import prisma from '../../shared/config/prisma';
import { createHttpError } from '../../shared/utils/httpError';
import { CreatePeriodeInput, UpdatePeriodeInput } from './periode.schema';

export const periodeService = {
  async findAllByPosyandu(posyanduId: string) {
    const [periodes, balitaGroups, lansiaGroups] = await Promise.all([
      prisma.periodePelayanan.findMany({
        where: { posyanduId },
        orderBy: [
          { status: 'asc' }, // AKTIF first
          { tanggal: 'desc' },
          { createdAt: 'desc' },
        ],
      }),
      prisma.pemeriksaanBalita.groupBy({
        by: ['tanggalPeriksa'],
        where: { balita: { posyanduId } },
        _count: { id: true },
      }),
      prisma.pemeriksaanLansia.groupBy({
        by: ['tanggalPeriksa'],
        where: { lansia: { posyanduId } },
        _count: { id: true },
      }),
    ]);

    const countByYearMonth = new Map<string, number>();
    for (const row of [...balitaGroups, ...lansiaGroups]) {
      const d = row.tanggalPeriksa;
      const key = `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`;
      countByYearMonth.set(key, (countByYearMonth.get(key) ?? 0) + row._count.id);
    }

    return periodes.map((p) => ({
      ...p,
      jumlahPemeriksaan: countByYearMonth.get(`${p.tahun}-${p.bulan}`) ?? 0,
    }));
  },

  async getActiveByPosyandu(posyanduId: string) {
    return prisma.periodePelayanan.findFirst({
      where: { posyanduId, status: 'AKTIF' },
      orderBy: { tanggal: 'desc' },
    });
  },

  async create(posyanduId: string, input: CreatePeriodeInput) {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Prevent creating future periods
    if (input.tahun > currentYear || (input.tahun === currentYear && input.bulan > currentMonth)) {
      throw createHttpError(
        'Periode bulan depan/masa mendatang belum dapat dibuat sebelum tanggal 1 bulan tersebut.',
        400
      );
    }

    // Prevent creating duplicate period for the same month & year in the same posyandu
    const existingSamePeriod = await prisma.periodePelayanan.findFirst({
      where: {
        posyanduId,
        bulan: input.bulan,
        tahun: input.tahun,
      },
    });
    if (existingSamePeriod) {
      throw createHttpError(
        `Periode untuk bulan ${input.bulan}/${input.tahun} sudah dibuat ("${existingSamePeriod.nama}"). Silakan aktifkan periode yang sudah ada.`,
        409
      );
    }

    const status = input.status || 'AKTIF';

    if (status === 'AKTIF') {
      await prisma.periodePelayanan.updateMany({
        where: { posyanduId, status: 'AKTIF' },
        data: { status: 'SELESAI' },
      });
    }

    return prisma.periodePelayanan.create({
      data: {
        posyanduId,
        nama: input.nama,
        bulan: input.bulan,
        tahun: input.tahun,
        tanggal: new Date(input.tanggal),
        status,
        catatan: input.catatan || null,
      },
    });
  },

  async update(id: string, input: UpdatePeriodeInput, posyanduId?: string) {
    const existing = await prisma.periodePelayanan.findFirst({
      where: {
        id,
        ...(posyanduId ? { posyanduId } : {}),
      },
    });

    if (!existing) {
      throw createHttpError('Periode pelayanan tidak ditemukan', 404);
    }

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    if (existing.tahun < currentYear || (existing.tahun === currentYear && existing.bulan < currentMonth)) {
      throw createHttpError(
        'Periode bulan yang sudah selesai bersifat read-only dan tidak dapat diubah.',
        400
      );
    }

    const nextBulan = input.bulan ?? existing.bulan;
    const nextTahun = input.tahun ?? existing.tahun;
    if (nextBulan !== existing.bulan || nextTahun !== existing.tahun) {
      const duplicate = await prisma.periodePelayanan.findFirst({
        where: {
          posyanduId: existing.posyanduId,
          bulan: nextBulan,
          tahun: nextTahun,
          id: { not: id },
        },
      });
      if (duplicate) {
        throw createHttpError(
          `Periode untuk bulan ${nextBulan}/${nextTahun} sudah ada ("${duplicate.nama}").`,
          409
        );
      }
    }

    if (input.status === 'AKTIF' && existing.status !== 'AKTIF') {
      await prisma.periodePelayanan.updateMany({
        where: { posyanduId: existing.posyanduId, status: 'AKTIF' },
        data: { status: 'SELESAI' },
      });
    }

    return prisma.periodePelayanan.update({
      where: { id },
      data: {
        ...(input.nama !== undefined && { nama: input.nama }),
        ...(input.bulan !== undefined && { bulan: input.bulan }),
        ...(input.tahun !== undefined && { tahun: input.tahun }),
        ...(input.tanggal !== undefined && { tanggal: new Date(input.tanggal) }),
        ...(input.status !== undefined && { status: input.status }),
        ...(input.catatan !== undefined && { catatan: input.catatan }),
      },
    });
  },

  async activate(posyanduId: string, id: string) {
    const existing = await prisma.periodePelayanan.findFirst({
      where: { id, posyanduId },
    });
    if (!existing) {
      throw createHttpError('Periode pelayanan tidak ditemukan', 404);
    }

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    if (existing.tahun < currentYear || (existing.tahun === currentYear && existing.bulan < currentMonth)) {
      throw createHttpError('Periode bulan yang sudah selesai tidak dapat diaktifkan kembali.', 400);
    }

    await prisma.periodePelayanan.updateMany({
      where: { posyanduId, status: 'AKTIF' },
      data: { status: 'SELESAI' },
    });

    return prisma.periodePelayanan.update({
      where: { id },
      data: { status: 'AKTIF' },
    });
  },

  async delete(id: string, posyanduId?: string) {
    const existing = await prisma.periodePelayanan.findFirst({
      where: {
        id,
        ...(posyanduId ? { posyanduId } : {}),
      },
    });

    if (!existing) {
      throw createHttpError('Periode pelayanan tidak ditemukan', 404);
    }

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    if (existing.tahun < currentYear || (existing.tahun === currentYear && existing.bulan < currentMonth)) {
      throw createHttpError(
        'Periode bulan yang sudah selesai bersifat read-only dan tidak dapat dihapus.',
        400
      );
    }

    const startDate = new Date(Date.UTC(existing.tahun, existing.bulan - 1, 1));
    const endDate = new Date(Date.UTC(existing.tahun, existing.bulan, 1));
    const [balitaCount, lansiaCount] = await Promise.all([
      prisma.pemeriksaanBalita.count({
        where: {
          balita: { posyanduId: existing.posyanduId },
          tanggalPeriksa: { gte: startDate, lt: endDate },
        },
      }),
      prisma.pemeriksaanLansia.count({
        where: {
          lansia: { posyanduId: existing.posyanduId },
          tanggalPeriksa: { gte: startDate, lt: endDate },
        },
      }),
    ]);

    const examCount = balitaCount + lansiaCount;
    if (examCount > 0) {
      throw createHttpError(
        `Periode "${existing.nama}" sudah memiliki ${examCount} data pemeriksaan dan tidak dapat dihapus. Anda masih dapat mengedit informasi periode.`,
        400
      );
    }

    return prisma.periodePelayanan.delete({
      where: { id },
    });
  },
};
