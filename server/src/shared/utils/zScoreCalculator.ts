import { bulanPenuh, weightLimits, weightCode, heightCode, ratioCode, hitungZScoreBBU, hitungZScoreTBU, hitungZScoreBBTB } from './screening';
export { hitungZScoreFromSD, hitungZScoreBBU, hitungZScoreTBU, hitungZScoreBBTB } from './screening';

export function hitungStatusBbU(
  beratBadan: number,
  usiaBulan: number,
  jenisKelamin: 'L' | 'P'
): 'SK' | 'K' | 'N' | 'L' {
  return weightCode(hitungZScoreBBU(beratBadan, usiaBulan, jenisKelamin));
}

export function hitungStatusTbU(
  tinggiBadan: number,
  usiaBulan: number,
  jenisKelamin: 'L' | 'P'
): 'SP' | 'P' | 'N' | 'T' {
  return heightCode(hitungZScoreTBU(tinggiBadan, usiaBulan, jenisKelamin));
}

export function hitungStatusBbTb(
  beratBadan: number,
  tinggiBadan: number,
  jenisKelamin: 'L' | 'P', usiaBulan: number
): 'SK' | 'K' | 'N' | 'G' {
  return ratioCode(hitungZScoreBBTB(beratBadan, tinggiBadan, jenisKelamin, usiaBulan));
}

// Hitung IMT Lansia
export function hitungIMT(beratBadan: number, tinggiBadan: number): number {
  if (tinggiBadan <= 0) return 0;
  const tbMeter = tinggiBadan / 100;
  return Number((beratBadan / (tbMeter * tbMeter)).toFixed(1));
}

export function normalizeStatusBbUCode(
  rawStatus?: string | null,
  beratBadan?: number,
  usiaBulan?: number,
  jenisKelamin?: string
): 'SK' | 'K' | 'N' | 'L' {
  if (rawStatus && typeof rawStatus === 'string' && rawStatus.trim() !== '' && rawStatus !== '-') {
    const s = rawStatus.trim().toUpperCase();
    if (s === 'SK' || s.includes('SANGAT KURANG') || s.includes('SEVERELY')) return 'SK';
    if (s === 'K' || s.includes('KURANG') || s.includes('UNDERWEIGHT')) return 'K';
    if (s === 'L' || s.includes('LEBIH') || s.includes('RISIKO')) return 'L';
    if (s === 'N' || s.includes('NORMAL')) return 'N';
  }
  const bb = Number(beratBadan);
  if (!isNaN(bb) && bb > 0 && usiaBulan !== undefined && usiaBulan >= 0) {
    const jk = (jenisKelamin === 'P' || jenisKelamin === 'p') ? 'P' : 'L';
    return hitungStatusBbU(bb, usiaBulan, jk);
  }
  return 'N';
}

export function normalizeStatusTbUCode(
  rawStatus?: string | null,
  tinggiBadan?: number,
  usiaBulan?: number,
  jenisKelamin?: string
): 'SP' | 'P' | 'N' | 'T' {
  if (rawStatus && typeof rawStatus === 'string' && rawStatus.trim() !== '' && rawStatus !== '-') {
    const s = rawStatus.trim().toUpperCase();
    if (s === 'SP' || s.includes('SANGAT PENDEK') || s.includes('SEVERELY')) return 'SP';
    if (s === 'P' || s.includes('PENDEK') || s.includes('STUNT')) return 'P';
    if (s === 'T' || s.includes('TINGGI')) return 'T';
    if (s === 'N' || s.includes('NORMAL')) return 'N';
  }
  const tb = Number(tinggiBadan);
  if (!isNaN(tb) && tb > 0 && usiaBulan !== undefined && usiaBulan >= 0) {
    const jk = (jenisKelamin === 'P' || jenisKelamin === 'p') ? 'P' : 'L';
    return hitungStatusTbU(tb, usiaBulan, jk);
  }
  return 'N';
}

export function normalizeStatusBbTbCode(
  rawStatus?: string | null,
  beratBadan?: number,
  tinggiBadan?: number,
  jenisKelamin?: string, usiaBulan?: number
): 'SK' | 'K' | 'N' | 'G' {
  if (rawStatus && typeof rawStatus === 'string' && rawStatus.trim() !== '' && rawStatus !== '-') {
    const s = rawStatus.trim().toUpperCase();
    if (s === 'SK' || s.includes('SANGAT KURUS') || s.includes('GIZI BURUK') || s.includes('SEVERE')) return 'SK';
    if (s === 'K' || s.includes('KURUS') || s.includes('GIZI KURANG') || s.includes('WASTED')) return 'K';
    if (s === 'G' || s === 'L' || s.includes('GEMUK') || s.includes('LEBIH') || s.includes('OBESITAS')) return 'G';
    if (s === 'N' || s.includes('NORMAL') || s.includes('BAIK')) return 'N';
  }
  const bb = Number(beratBadan);
  const tb = Number(tinggiBadan);
  if (usiaBulan !== undefined && !isNaN(bb) && bb > 0 && !isNaN(tb) && tb > 0) {
    const jk = (jenisKelamin === 'P' || jenisKelamin === 'p') ? 'P' : 'L';
    return hitungStatusBbTb(bb, tb, jk, usiaBulan);
  }
  return 'N';
}


// Hitung ulang saat dibaca tanpa menulis ulang riwayat.
export function measuredExam<T extends {tanggalPeriksa: Date; usiaBulan: number; beratBadan: unknown; tinggiBadan: unknown}>(
  exam: T, child: {tanggalLahir: Date; jenisKelamin: 'L' | 'P'}
) {
  const usiaBulan = bulanPenuh(child.tanggalLahir, exam.tanggalPeriksa);
  const bb = Number(exam.beratBadan), tb = Number(exam.tinggiBadan), sex = child.jenisKelamin;
  if (!(bb > 0) || !weightLimits(tb, sex, usiaBulan)) return { ...exam, usiaBulan };
  return {
    ...exam, usiaBulan,
    statusBbU: hitungStatusBbU(bb, usiaBulan, sex),
    statusTbU: hitungStatusTbU(tb, usiaBulan, sex),
    statusBbTb: hitungStatusBbTb(bb, tb, sex, usiaBulan),
  };
}
