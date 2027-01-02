import { BBU_DATA, TBU_DATA, BBPB_DATA, BBTB_DATA, IMTU_DATA, SDArray } from './antropometriData';

type Sex = 'L' | 'P';
export function bulanPenuh(birth: Date, date: Date) {
  return (date.getUTCFullYear() - birth.getUTCFullYear()) * 12 +
    date.getUTCMonth() - birth.getUTCMonth() - Number(date.getUTCDate() < birth.getUTCDate());
}

// Interpolasi hanya di antara baris tabel. Jangan gunakan baris ujung untuk ukuran di luar tabel.
export function weightLimits(cm: number, sex: Sex, age: number): SDArray | undefined {
  if (!Number.isInteger(age) || age < 0 || age > 60 || (sex !== "L" && sex !== "P")) return;
  const rows = (age <= 24 ? BBPB_DATA : BBTB_DATA)[sex];
  const index = (cm - rows[0].tb) * 2;
  const lower = rows[Math.floor(index)], upper = rows[Math.ceil(index)];
  if (!lower || !upper) return;
  if (lower === upper) return lower.sds;
  return lower.sds.map((v, i) => Number((v + (upper.sds[i] - v) * (index % 1)).toFixed(8))) as SDArray;
}

// Perkiraan untuk grafik. Batas kategori mengikuti kolom tabel tanpa pembulatan z.
export function hitungZScoreFromSD(value: number, limits?: SDArray) {
  if (!limits) return NaN;
  const i = Math.min(5, limits.filter(x => x < value).length - 1);
  const left = Math.max(0, i);
  return left - 3 + (value - limits[left]) / (limits[left + 1] - limits[left]);
}
export const hitungZScoreBBU = (kg: number, age: number, sex: Sex) =>
  hitungZScoreFromSD(kg, BBU_DATA[sex][age]);
export const hitungZScoreTBU = (cm: number, age: number, sex: Sex) =>
  hitungZScoreFromSD(cm, TBU_DATA[sex][age]);
export const hitungZScoreBBTB = (kg: number, cm: number, sex: Sex, age: number) =>
  hitungZScoreFromSD(kg, weightLimits(cm, sex, age));

export function gizi(z: number) {
  if (!Number.isFinite(z)) return 'Di luar tabel';
  if (z < -3) return 'Gizi Buruk';
  if (z < -2) return 'Gizi Kurang';
  if (z <= 1) return 'Gizi Baik';
  if (z <= 2) return 'Berisiko Gizi Lebih';
  return z <= 3 ? 'Gizi Lebih' : 'Obesitas';
}

export function weightCode(z: number) {
  if (!Number.isFinite(z)) throw new RangeError('BB/U di luar tabel');
  return z < -3 ? 'SK' : z < -2 ? 'K' : z <= 1 ? 'N' : 'L';
}
export function heightCode(z: number) {
  if (!Number.isFinite(z)) throw new RangeError('PB/U atau TB/U di luar tabel');
  return z < -3 ? 'SP' : z < -2 ? 'P' : z <= 3 ? 'N' : 'T';
}
// Kode G tetap kompatibel dengan enum lama. Tampilkan kategori rinci dari pengukuran.
export function ratioCode(z: number) {
  if (!Number.isFinite(z)) throw new RangeError('BB/PB atau BB/TB di luar tabel');
  return z < -3 ? 'SK' : z < -2 ? 'K' : z <= 1 ? 'N' : 'G';
}
export const weightLabels = { SK: 'Sangat Kurang', K: 'Kurang', N: 'Normal', L: 'Risiko BB Lebih' } as const;
export const heightLabels = { SP: 'Sangat Pendek', P: 'Pendek', N: 'Normal', T: 'Tinggi' } as const;

export function imtUsia(kg: number, cm: number, age: number, sex: Sex) {
  if (!(kg > 0 && cm > 0) || !IMTU_DATA[sex]?.[age]) return 'Di luar tabel';
  return gizi(hitungZScoreFromSD(kg * 10000 / (cm * cm), IMTU_DATA[sex][age]));
}

export function childStatus(exam: {beratBadan: unknown; tinggiBadan: unknown; usiaBulan: number}, sex: Sex) {
  const kg = Number(exam.beratBadan), cm = Number(exam.tinggiBadan), age = exam.usiaBulan;
  if ((sex !== 'L' && sex !== 'P') || !Number.isInteger(age) || !(kg > 0 && cm > 0) || !weightLimits(cm, sex, age)) return 'Periksa ulang data antropometri';
  const w = hitungZScoreBBU(kg, age, sex), h = hitungZScoreTBU(cm, age, sex);
  const ratio = gizi(hitungZScoreBBTB(kg, cm, sex, age));
  const bmi = imtUsia(kg, cm, age, sex);
  return [
    ({ SK: 'BB Sangat Kurang', K: 'BB Kurang', L: 'Risiko BB Lebih', N: '' })[weightCode(w)],
    heightCode(h) === 'N' ? '' : heightLabels[heightCode(h)],
    ratio !== 'Gizi Baik' ? (age <= 24 ? 'BB/PB: ' : 'BB/TB: ') + ratio : '',
    bmi !== 'Gizi Baik' ? 'IMT/U: ' + bmi : '',
  ].filter(Boolean).join(' · ') || 'Normal';
}

// Skrining satu pengukuran, bukan diagnosis DM. KMK HK.01.07/MENKES/84/2026.
export function gdsLabel(value: number) {
  if (!(value > 0)) return 'GDS belum tersedia';
  if (value < 70) return 'GDS Rendah';
  return value >= 200 ? 'GDS Tinggi' : value >= 140 ? 'GDS Perlu Periksa Ulang' : 'GDS 70–<140 mg/dL';
}
export function adultStatus(exam: {tekananDarahSistol?: unknown; tekananDarahDiastol?: unknown; gulaDarahSewaktu?: unknown; kolesterol?: unknown}) {
  const s = Number(exam.tekananDarahSistol), d = Number(exam.tekananDarahDiastol);
  const g = Number(exam.gulaDarahSewaktu), k = Number(exam.kolesterol);
  const priority = s >= 160 || d >= 100 || g >= 200 || (g > 0 && g < 70);
  const highBP = s >= 140 || d >= 90;
  const status = [
    highBP ? 'Tekanan Darah Tinggi' : !(s > 0 && d > 0) ? 'TD belum tersedia' : '',
    g >= 70 && g < 140 ? '' : gdsLabel(g),
    k >= 240 ? 'Kolesterol Tinggi' : k >= 200 ? 'Kolesterol Sedikit Tinggi' : '',
  ].filter(Boolean).join(' · ') || 'Normal';
  const message = [
    g > 0 && g < 70 || g >= 200 ? 'Segera hubungi tenaga kesehatan untuk evaluasi GDS.' : '',
    g >= 140 && g < 200 ? 'Ulangi pemeriksaan GDS pada hari yang sama.' : '',
    highBP ? 'Ukur kembali tekanan darah setelah 3–5 menit dan konsultasikan hasilnya.' : '',
    k >= 200 ? 'Konsultasikan hasil kolesterol dengan tenaga kesehatan.' : '',
  ].filter(Boolean).join(' ');
  return { message, status, priority, highBP, warning: status !== 'Normal' };
}
