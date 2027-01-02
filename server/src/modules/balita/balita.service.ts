import { measuredExam } from '../../shared/utils/zScoreCalculator';
import { childStatus, weightLimits } from '../../shared/utils/screening';
import prisma from '../../shared/config/prisma';
import { hitungStatusBbU, hitungStatusTbU, hitungStatusBbTb } from '../../shared/utils/zScoreCalculator';
import { hitungUsiaBulan, kelompokUsiaBulan } from './balita.helper';
import cacheService from '../../shared/services/cache.service';

export const balitaService = {
  async findAll(
    posyanduId: string,
    search?: string,
    kelompokUsia?: string,
    tindakLanjut?: string,
    page: number = 1,
    limit: number = 10
  ) {
    const skip = (page - 1) * limit;
    const where: any = {
      posyanduId,
      ...(search && { nama: { contains: search, mode: 'insensitive' } }),
    };

    if (!kelompokUsia && (!tindakLanjut || tindakLanjut === 'semua')) {
      const [total, balitas] = await Promise.all([
        prisma.balita.count({ where }),
        prisma.balita.findMany({
          where,
          orderBy: { nama: 'asc' },
          skip,
          take: limit,
          include: {
            pemeriksaans: {
              orderBy: { tanggalPeriksa: 'desc' },
            },
          },
        }),
      ]);

      const data = balitas.map((b) => {
        const usiaBulan = hitungUsiaBulan(b.tanggalLahir);
        const kelompok = kelompokUsiaBulan(usiaBulan);
        return { ...b, usiaBulan, kelompokUsia: kelompok, pemeriksaans: b.pemeriksaans.map(p => measuredExam(p, b)) };
      });

      const totalPages = Math.ceil(total / limit) || 1;
      return { data, meta: { page, limit, total, totalPages } };
    } else {
      const allBalitas = await prisma.balita.findMany({
        where,
        orderBy: { nama: 'asc' },
        include: {
          pemeriksaans: {
            orderBy: { tanggalPeriksa: 'desc' },
          },
        },
      });

      const filtered = allBalitas
        .map((b) => {
          const usiaBulan = hitungUsiaBulan(b.tanggalLahir);
          const kelompok = kelompokUsiaBulan(usiaBulan);
          return { ...b, usiaBulan, kelompokUsia: kelompok, pemeriksaans: b.pemeriksaans.map(p => measuredExam(p, b)) };
        })
        .filter((b) => {
          if (kelompokUsia && b.kelompokUsia !== kelompokUsia) return false;
          if (tindakLanjut && tindakLanjut !== 'semua') {
            const latestExam = b.pemeriksaans?.[0];
            if (tindakLanjut === 'perlu_tindak_lanjut') {
              return latestExam && childStatus(latestExam, b.jenisKelamin) !== 'Normal';
            }
            if (tindakLanjut === 'normal') {
              return Boolean(latestExam && childStatus(latestExam, b.jenisKelamin) === 'Normal');
            }
            if (tindakLanjut === 'belum_periksa') {
              return !latestExam;
            }
          }
          return true;
        });

      const total = filtered.length;
      const totalPages = Math.ceil(total / limit) || 1;
      const data = filtered.slice(skip, skip + limit);

      return { data, meta: { page, limit, total, totalPages } };
    }
  },


  async findById(id: string, posyanduId: string) {
    const child = await prisma.balita.findFirst({
      where: { id, posyanduId },
      include: {
        pemeriksaans: {
          orderBy: { tanggalPeriksa: 'desc' },
        },
      },
    });
    return child && { ...child, pemeriksaans: child.pemeriksaans.map(p => measuredExam(p, child)) };
  },

  async create(posyanduId: string, data: any) {
    const result = await prisma.balita.create({
      data: { ...data, posyanduId },
    });
    cacheService.delByPattern(`dashboard:*:${posyanduId}*`).catch(() => {});
    return result;
  },

  async update(id: string, posyanduId: string, data: Parameters<typeof prisma.balita.update>[0]['data']) {
    const balita = await prisma.balita.findFirst({ where: { id, posyanduId } });
    if (!balita) throw new Error('Balita tidak ditemukan');
    const result = await prisma.balita.update({ where: { id }, data });
    cacheService.delByPattern(`dashboard:*:${posyanduId}*`).catch(() => {});
    return result;
  },

  async delete(id: string, posyanduId: string) {
    const balita = await prisma.balita.findFirst({ where: { id, posyanduId } });
    if (!balita) throw new Error('Balita tidak ditemukan');
    const result = await prisma.balita.delete({ where: { id } });
    cacheService.delByPattern(`dashboard:*:${posyanduId}*`).catch(() => {});
    return result;
  },

  // ── Pemeriksaan Balita ─────────────────────────────────────
  async findAllPemeriksaan(balitaId: string) {
    return prisma.pemeriksaanBalita.findMany({
      where: { balitaId },
      orderBy: { tanggalPeriksa: 'desc' },
    });
  },

  async createPemeriksaan(
    balitaId: string,
    data: {
      tanggalPeriksa: Date;
      beratBadan: number;
      tinggiBadan: number;
      lingkarKepala?: number;
      lingkarLengan?: number;
      statusBbU?: 'SK' | 'K' | 'N' | 'L';
      statusTbU?: 'SP' | 'P' | 'N' | 'T';
      statusBbTb?: 'SK' | 'K' | 'N' | 'G';
      statusKms?: string;
      vitaminA: boolean;
      asiEksklusif?: boolean;
      obatCacing?: boolean;
      statusImunisasi?: string;
      petugas?: string;
    },
    posyanduId?: string
  ) {
    const balita = await prisma.balita.findFirst({
      where: {
        id: balitaId,
        ...(posyanduId ? { posyanduId } : {}),
      },
    });
    if (!balita) throw new Error('Balita tidak ditemukan');

    const usiaBulan = hitungUsiaBulan(balita.tanggalLahir, data.tanggalPeriksa);

    if (!weightLimits(Number(data.tinggiBadan), balita.jenisKelamin, usiaBulan)) {
      throw new RangeError('Di luar tabel Kemenkes. Periksa usia 0–60 bulan, PB 45–110 cm atau TB 65–120 cm sesuai usia.');
    }
    const statusBbU = hitungStatusBbU(Number(data.beratBadan), usiaBulan, balita.jenisKelamin);
    const statusTbU = hitungStatusTbU(Number(data.tinggiBadan), usiaBulan, balita.jenisKelamin);
    const statusBbTb = hitungStatusBbTb(Number(data.beratBadan), Number(data.tinggiBadan), balita.jenisKelamin, usiaBulan);

    const periksaDate = new Date(data.tanggalPeriksa);
    const startOfMonth = new Date(Date.UTC(periksaDate.getUTCFullYear(), periksaDate.getUTCMonth(), 1));
    const endOfMonth = new Date(Date.UTC(periksaDate.getUTCFullYear(), periksaDate.getUTCMonth() + 1, 0, 23, 59, 59, 999));

    const existingExam = await prisma.pemeriksaanBalita.findFirst({
      where: {
        balitaId,
        tanggalPeriksa: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    let result;
    if (existingExam) {
      result = await prisma.pemeriksaanBalita.update({
        where: { id: existingExam.id },
        data: {
          ...data,
          statusBbU,
          statusTbU,
          statusBbTb,
          usiaBulan,
        },
      });
    } else {
      result = await prisma.pemeriksaanBalita.create({
        data: {
          ...data,
          statusBbU,
          statusTbU,
          statusBbTb,
          balitaId,
          usiaBulan,
        },
      });
    }

    cacheService.delByPattern(`dashboard:*:${balita.posyanduId}*`).catch(() => {});
    return result;
  },

  async updatePemeriksaan(
    id: string,
    posyanduId: string,
    data: Partial<Parameters<typeof prisma.pemeriksaanBalita.update>[0]['data']>
  ) {
    // Verifikasi pemeriksaan ini milik posyandu yang benar (cegah IDOR)
    const existing = await prisma.pemeriksaanBalita.findFirst({
      where: { id, balita: { posyanduId } },
      include: { balita: true },
    });
    if (!existing) throw new Error('Pemeriksaan tidak ditemukan atau akses ditolak');
    const { tanggalLahir, jenisKelamin } = existing.balita;
    const date = data.tanggalPeriksa instanceof Date ? data.tanggalPeriksa : existing.tanggalPeriksa;
    const usiaBulan = hitungUsiaBulan(tanggalLahir, date);
    const bb = Number(data.beratBadan ?? existing.beratBadan);
    const tb = Number(data.tinggiBadan ?? existing.tinggiBadan);
    if (!weightLimits(tb, jenisKelamin, usiaBulan)) {
      throw new RangeError('Di luar tabel Kemenkes. Periksa usia 0–60 bulan, PB 45–110 cm atau TB 65–120 cm sesuai usia.');
    }
    const result = await prisma.pemeriksaanBalita.update({
      where: { id },
      data: {
        ...data, usiaBulan,
        statusBbU: hitungStatusBbU(bb, usiaBulan, jenisKelamin),
        statusTbU: hitungStatusTbU(tb, usiaBulan, jenisKelamin),
        statusBbTb: hitungStatusBbTb(bb, tb, jenisKelamin, usiaBulan),
      },
    });
    cacheService.delByPattern(`dashboard:*:${posyanduId}*`).catch(() => {});
    return result;
  },

  async deletePemeriksaan(id: string, posyanduId: string) {
    // Verifikasi pemeriksaan ini milik posyandu yang benar (cegah IDOR)
    const existing = await prisma.pemeriksaanBalita.findFirst({
      where: { id, balita: { posyanduId } },
    });
    if (!existing) throw new Error('Pemeriksaan tidak ditemukan atau akses ditolak');
    const result = await prisma.pemeriksaanBalita.delete({ where: { id } });
    cacheService.delByPattern(`dashboard:*:${posyanduId}*`).catch(() => {});
    return result;
  },
};
