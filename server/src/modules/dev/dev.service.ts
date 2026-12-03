import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../shared/config/prisma';
import { createHttpError } from '../../shared/utils/httpError';

export const devService = {
  async login(data: { emailOrUsername: string; password: string }) {
    const { emailOrUsername, password } = data;
    const identifier = emailOrUsername?.trim();

    if (!identifier || !password) {
      throw createHttpError('Email/username dan password wajib diisi', 400);
    }

    const devUser = await prisma.devUser.findFirst({
      where: {
        OR: [
          { email: identifier.toLowerCase() },
          { username: identifier },
        ],
      },
    });

    if (!devUser || !(await bcrypt.compare(password, devUser.password))) {
      throw createHttpError('Email/username atau password salah', 401);
    }

    if (!devUser.isActive) {
      throw createHttpError('Akun Developer Anda telah dinonaktifkan', 403);
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET tidak dikonfigurasi');

    const token = jwt.sign(
      { userId: devUser.id, posyanduId: 'dev', role: 'DEV', nama: devUser.nama },
      secret,
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'] }
    );

    return {
      token,
      dev: {
        id: devUser.id,
        nama: devUser.nama,
        username: devUser.username,
        email: devUser.email,
        role: 'DEV' as const,
      },
    };
  },

  async getMe(userId: string) {
    const devUser = await prisma.devUser.findUnique({
      where: { id: userId },
      select: { id: true, nama: true, username: true, email: true, isActive: true },
    });

    if (!devUser) {
      throw createHttpError('Akun Developer tidak ditemukan', 404);
    }
    if (!devUser.isActive) {
      throw createHttpError('Akun Developer Anda telah dinonaktifkan', 403);
    }

    return {
      id: devUser.id,
      nama: devUser.nama,
      username: devUser.username,
      email: devUser.email,
      role: 'DEV' as const,
    };
  },

  async listPosyandu() {
    const posyanduList = await prisma.posyandu.findMany({
      orderBy: [{ createdAt: 'desc' }],
      include: {
        kaders: {
          where: { role: 'OWNER' },
          select: { id: true, nama: true, username: true, email: true, createdAt: true },
          take: 1,
        },
        _count: {
          select: {
            kaders: true,
            balitas: true,
            lansias: true,
            periodePelayanans: true,
          },
        },
      },
    });

    return posyanduList.map((p) => ({
      id: p.id,
      nama: p.nama,
      desa: p.desa,
      kecamatan: p.kecamatan,
      alamat: p.alamat,
      status: p.status,
      createdAt: p.createdAt,
      owner: p.kaders[0] ?? null,
      kaderCount: p._count.kaders,
      balitaCount: p._count.balitas,
      lansiaCount: p._count.lansias,
      periodeCount: p._count.periodePelayanans,
    }));
  },

  async getPosyanduPreview(id: string) {
    const posyandu = await prisma.posyandu.findUnique({
      where: { id },
      select: {
        id: true,
        nama: true,
        desa: true,
        kecamatan: true,
        alamat: true,
        status: true,
        createdAt: true,
      },
    });

    if (!posyandu) {
      throw createHttpError('Posyandu tidak ditemukan', 404);
    }

    const [
      kaders,
      periodes,
      balitas,
      lansias,
      totalBalita,
      totalLansia,
      totalPemeriksaanBalita,
      totalPemeriksaanLansia,
    ] = await Promise.all([
      prisma.kader.findMany({
        where: { posyanduId: id },
        orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          nama: true,
          username: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      }),
      prisma.periodePelayanan.findMany({
        where: { posyanduId: id },
        orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
        take: 12,
        select: {
          id: true,
          nama: true,
          bulan: true,
          tahun: true,
          tanggal: true,
          status: true,
        },
      }),
      prisma.balita.findMany({
        where: { posyanduId: id },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          nama: true,
          jenisKelamin: true,
          tanggalLahir: true,
          namaIbu: true,
          alamat: true,
          pemeriksaans: {
            orderBy: { tanggalPeriksa: 'desc' },
            take: 1,
            select: {
              tanggalPeriksa: true,
              usiaBulan: true,
              beratBadan: true,
              tinggiBadan: true,
              statusBbU: true,
              statusTbU: true,
              statusBbTb: true,
            },
          },
        },
      }),
      prisma.lansia.findMany({
        where: { posyanduId: id },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          nama: true,
          jenisKelamin: true,
          tanggalLahir: true,
          rtRw: true,
          riwayatHt: true,
          riwayatDm: true,
          pemeriksaans: {
            orderBy: { tanggalPeriksa: 'desc' },
            take: 1,
            select: {
              tanggalPeriksa: true,
              beratBadan: true,
              tinggiBadan: true,
              tekananDarahSistol: true,
              tekananDarahDiastol: true,
              gulaDarahSewaktu: true,
            },
          },
        },
      }),
      prisma.balita.count({ where: { posyanduId: id } }),
      prisma.lansia.count({ where: { posyanduId: id } }),
      prisma.pemeriksaanBalita.count({ where: { balita: { posyanduId: id } } }),
      prisma.pemeriksaanLansia.count({ where: { lansia: { posyanduId: id } } }),
    ]);

    return {
      posyandu,
      summary: {
        totalKader: kaders.length,
        totalBalita,
        totalLansia,
        totalPemeriksaanBalita,
        totalPemeriksaanLansia,
        totalPeriode: periodes.length,
      },
      kaders,
      periodes,
      balitas: balitas.map((b) => ({
        id: b.id,
        nama: b.nama,
        jenisKelamin: b.jenisKelamin,
        tanggalLahir: b.tanggalLahir,
        namaIbu: b.namaIbu,
        alamat: b.alamat,
        latestExam: b.pemeriksaans[0] ?? null,
      })),
      lansias: lansias.map((l) => ({
        id: l.id,
        nama: l.nama,
        jenisKelamin: l.jenisKelamin,
        tanggalLahir: l.tanggalLahir,
        rtRw: l.rtRw,
        riwayatHt: l.riwayatHt,
        riwayatDm: l.riwayatDm,
        latestExam: l.pemeriksaans[0] ?? null,
      })),
    };
  },

  async updatePosyanduStatus(id: string, status: 'APPROVED' | 'REJECTED') {
    const existing = await prisma.posyandu.findUnique({ where: { id } });
    if (!existing) {
      throw createHttpError('Posyandu tidak ditemukan', 404);
    }

    return prisma.posyandu.update({
      where: { id },
      data: { status },
      select: { id: true, nama: true, status: true },
    });
  },
};
