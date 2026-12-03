"use client";

import React from "react";

export interface KartuPemeriksaanPrintProps {
  posyanduInfo: {
    nama: string;
    desa?: string;
    kecamatan?: string;
  };
  periodeLabel: string;
  lansia: {
    nama: string;
    nik?: string;
    tanggalLahir?: string;
    jenisKelamin?: "L" | "P";
    riwayatHt?: boolean;
    riwayatDm?: boolean;
  };
  exam: {
    tanggalPeriksa: string;
    beratBadan: number;
    tinggiBadan: number;
    tekananDarahSistol: number;
    tekananDarahDiastol: number;
    gulaDarahSewaktu: number;
    lingkarPerut: number;
    kolesterol?: number | null;
    asamUrat?: number | null;
    keluhan?: string | null;
    tindakan?: string | null;
    petugas?: string | null;
  };
}

function getConditionSummary(exam: KartuPemeriksaanPrintProps["exam"]) {
  const sistol = exam.tekananDarahSistol || 0;
  const diastol = exam.tekananDarahDiastol || 0;
  const gds = exam.gulaDarahSewaktu || 0;

  if (sistol >= 160 || diastol >= 100 || gds >= 250) {
    return {
      title: "Perlu Tindak Lanjut Petugas",
      message:
        "Tekanan darah atau gula darah sangat tinggi. Disarankan segera memeriksakan diri ke Puskesmas atau dokter terdekat.",
    };
  }
  if (sistol >= 140 || diastol >= 90 || gds >= 140) {
    return {
      title: "Perlu Pengawasan Rutin",
      message:
        "Hasil pemeriksaan memerlukan pemantauan berkala. Disarankan mengikuti jadwal pemeriksaan Posyandu berikutnya.",
    };
  }
  return {
    title: "Kondisi Terpantau",
    message:
      "Hasil pemeriksaan berada dalam batas pantauan rutin. Pertahankan pola makan seimbang dan aktivitas fisik.",
  };
}

export default function KartuPemeriksaanPrint({
  posyanduInfo,
  periodeLabel,
  lansia,
  exam,
}: KartuPemeriksaanPrintProps) {
  const summary = getConditionSummary(exam);
  const imt =
    exam.beratBadan && exam.tinggiBadan
      ? (exam.beratBadan / Math.pow(exam.tinggiBadan / 100, 2)).toFixed(1)
      : "-";

  return (
    <div className="bg-white text-slate-900 p-6 max-w-2xl mx-auto border border-slate-300 rounded-xl print:border-0 print:p-2">
      <div className="border-b-2 border-teal-700 pb-3 mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
            Kartu Hasil Pemeriksaan Lansia
          </p>
          <h2 className="text-lg font-extrabold text-slate-900">{posyanduInfo.nama}</h2>
          {(posyanduInfo.desa || posyanduInfo.kecamatan) && (
            <p className="text-xs text-slate-600">
              {posyanduInfo.desa ? `Desa ${posyanduInfo.desa}` : ""}
              {posyanduInfo.desa && posyanduInfo.kecamatan ? " • " : ""}
              {posyanduInfo.kecamatan ? `Kec. ${posyanduInfo.kecamatan}` : ""}
            </p>
          )}
        </div>
        <div className="text-right text-xs">
          <p className="font-bold text-slate-700">{periodeLabel}</p>
          <p className="text-slate-500">
            Periksa:{" "}
            {new Date(exam.tanggalPeriksa).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4">
        <div>
          <span className="text-slate-500 block">Nama Peserta</span>
          <strong className="text-slate-900 text-sm">{lansia.nama}</strong>
        </div>
        <div>
          <span className="text-slate-500 block">NIK</span>
          <strong className="text-slate-900">{lansia.nik || "-"}</strong>
        </div>
        <div>
          <span className="text-slate-500 block">Jenis Kelamin</span>
          <strong className="text-slate-900">
            {lansia.jenisKelamin === "L" ? "Laki-laki" : lansia.jenisKelamin === "P" ? "Perempuan" : "-"}
          </strong>
        </div>
        <div>
          <span className="text-slate-500 block">Riwayat Penyakit</span>
          <strong className="text-slate-900">
            {[lansia.riwayatHt ? "Hipertensi" : null, lansia.riwayatDm ? "Diabetes" : null]
              .filter(Boolean)
              .join(", ") || "Tidak Ada"}
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-xs mb-4">
        <div className="p-2.5 border border-slate-200 rounded-lg">
          <span className="text-slate-500 block">Berat / Tinggi</span>
          <strong className="text-slate-900">
            {exam.beratBadan} kg / {exam.tinggiBadan} cm
          </strong>
        </div>
        <div className="p-2.5 border border-slate-200 rounded-lg">
          <span className="text-slate-500 block">IMT</span>
          <strong className="text-slate-900">{imt}</strong>
        </div>
        <div className="p-2.5 border border-slate-200 rounded-lg">
          <span className="text-slate-500 block">Lingkar Perut</span>
          <strong className="text-slate-900">{exam.lingkarPerut} cm</strong>
        </div>
        <div className="p-2.5 border border-slate-200 rounded-lg">
          <span className="text-slate-500 block">Tekanan Darah</span>
          <strong className="text-slate-900">
            {exam.tekananDarahSistol}/{exam.tekananDarahDiastol} mmHg
          </strong>
        </div>
        <div className="p-2.5 border border-slate-200 rounded-lg">
          <span className="text-slate-500 block">Gula Darah Sewaktu</span>
          <strong className="text-slate-900">{exam.gulaDarahSewaktu} mg/dL</strong>
        </div>
        <div className="p-2.5 border border-slate-200 rounded-lg">
          <span className="text-slate-500 block">Kolesterol / As. Urat</span>
          <strong className="text-slate-900">
            {exam.kolesterol ? `${exam.kolesterol}` : "-"} / {exam.asamUrat ? `${exam.asamUrat}` : "-"} mg/dL
          </strong>
        </div>
      </div>

      {(exam.keluhan || exam.tindakan) && (
        <div className="text-xs space-y-1.5 border border-slate-200 rounded-lg p-3 mb-4">
          {exam.keluhan && (
            <p>
              <strong className="text-slate-700">Keluhan:</strong> {exam.keluhan}
            </p>
          )}
          {exam.tindakan && (
            <p>
              <strong className="text-slate-700">Tindakan / Edukasi:</strong> {exam.tindakan}
            </p>
          )}
        </div>
      )}

      <div className="p-3 bg-teal-50/60 border border-teal-200 rounded-lg text-xs mb-4">
        <p className="font-extrabold text-teal-900">{summary.title}</p>
        <p className="text-teal-800 mt-0.5">{summary.message}</p>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200">
        <span>Petugas: {exam.petugas || "-"}</span>
        <span>Dicetak melalui SIIP Posyandu</span>
      </div>
    </div>
  );
}
