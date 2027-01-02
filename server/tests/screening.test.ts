import test from 'node:test';
import assert from 'node:assert/strict';
import { BBU_DATA, TBU_DATA, BBPB_DATA, BBTB_DATA, IMTU_DATA } from '../src/shared/utils/antropometriData';
import { adultStatus, bulanPenuh, childStatus, gizi, heightCode, hitungZScoreFromSD, weightLimits } from '../src/shared/utils/screening';
import { measuredExam } from '../src/shared/utils/zScoreCalculator';
import { hitungStatusBbTb } from '../../client/src/lib/zScoreCalculator';

test('Kedua jenis kelamin dan semua kolom tabel -3 sampai +3 SD', () => {
  for (const sex of ['L', 'P'] as const) {
    for (const table of [BBU_DATA, TBU_DATA, IMTU_DATA]) {
      assert.equal(Object.keys(table[sex]).length, 61);
      for (let age = 0; age <= 60; age++) {
        const row = table[sex][age];
        row.forEach((v, i) => assert.equal(hitungZScoreFromSD(v,row), i - 3));
      }
    }
    for (const age of [24,25]) {
      const rows = (age === 24 ? BBPB_DATA : BBTB_DATA)[sex];
      assert.equal(rows.length, age === 24 ? 131 : 111);
      for (const {tb,sds} of rows) {
        assert.deepEqual(weightLimits(tb,sex,age),sds);
        sds.forEach((v,i) => assert.equal(hitungStatusBbTb(v,tb,sex,age),gizi(i-3)));
      }
    }
  }
});

test('Batas PB, TB, usia penuh, dan ukuran di luar tabel', () => {
  assert.equal(bulanPenuh(new Date('2024-01-20'),new Date('2026-02-19')),24);
  assert.equal(TBU_DATA.L[24][3],87.8);
  assert.equal(TBU_DATA.P[24][3],86.4);
  assert.deepEqual(weightLimits(45,'L',0),[1.9,2,2.2,2.4,2.7,3,3.3]);
  assert.equal(weightLimits(64,'P',25), undefined);
  assert.equal(weightLimits(90,'P',61), undefined);
  assert.equal(heightCode(3),'N');
  assert.equal(heightCode(3.01),'T');
  assert.deepEqual([-3.01,-3,-2,1,1.01,2,2.01,3,3.01].map(gizi),
    ['Gizi Buruk','Gizi Kurang','Gizi Baik','Gizi Baik','Berisiko Gizi Lebih','Berisiko Gizi Lebih','Gizi Lebih','Gizi Lebih','Obesitas']);
});

test('Ringkasan pengukuran tetap sama ketika data lama dibaca ulang', () => {
  const raw = { tanggalPeriksa: new Date('2026-02-19'), usiaBulan:25, beratBadan:8, tinggiBadan:87.8, statusBbTb:'N' };
  const read = measuredExam(raw,{tanggalLahir:new Date('2024-01-20'), jenisKelamin:'L'});
  assert.equal(read.usiaBulan,24);
  assert.equal(childStatus(read,'L'),childStatus({...raw,usiaBulan:24},'L'));
  assert.match(childStatus(read,'L'),/BB\/PB: Gizi/);
  assert.equal(raw.statusBbTb,'N');
});

test('GDS, tekanan darah dan kolesterol tidak saling menutupi', () => {
  const adult = (g: number, s=120, d=80, k=150) => adultStatus({gulaDarahSewaktu:g, tekananDarahSistol:s, tekananDarahDiastol:d, kolesterol:k});
  assert.deepEqual([69,70,139,140,199,200].map(v=>adult(v).status),
    ['GDS Rendah','Normal','Normal','GDS Perlu Periksa Ulang','GDS Perlu Periksa Ulang','GDS Tinggi']);
  assert.equal(adult(280,145,90).priority,true);
  assert.match(adult(280,145,90).status,/Tekanan Darah Tinggi .*GDS Tinggi/);
  assert.match(adult(110,120,95).status,/Tekanan/);
  assert.match(adult(110,120,80,240).status,/Kolesterol/);
  assert.notEqual(adult(0).status,'Normal');
});

test('Batas kolesterol total dan tindak lanjut GDS', () => {
  const exam = { tekananDarahSistol: 120, tekananDarahDiastol: 80, gulaDarahSewaktu: 165 };
  assert.match(adultStatus(exam).message, /hari yang sama/);
  for (const kolesterol of [200,239]) {
    assert.match(adultStatus({...exam, kolesterol}).status, /Kolesterol Sedikit Tinggi/);
  }
  assert.match(adultStatus({...exam, kolesterol: 240}).status, /Kolesterol Tinggi/);
});
