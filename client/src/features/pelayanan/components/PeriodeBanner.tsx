"use client";

import React from "react";
import { AlertTriangle, Calendar, Eye, Plus, Settings } from "lucide-react";
import { PeriodePelayanan } from "@/lib/api";

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

interface PeriodeBannerProps {
  activePeriode?: PeriodePelayanan | null;
  onOpenPeriodeModal?: () => void;
}

export default function PeriodeBanner({
  activePeriode,
  onOpenPeriodeModal,
}: PeriodeBannerProps) {
  const now = new Date();
  const curBulan = now.getMonth() + 1;
  const curTahun = now.getFullYear();
  const currentMonthLabel = `${NAMA_BULAN[curBulan - 1]} ${curTahun}`;
  const isCurrentMonth = activePeriode?.bulan === curBulan && activePeriode?.tahun === curTahun;
  const isPastPeriod = Boolean(
    activePeriode &&
      (activePeriode.tahun < curTahun ||
        (activePeriode.tahun === curTahun && activePeriode.bulan < curBulan))
  );
  const isPeriodAktif = activePeriode?.status === "AKTIF" && isCurrentMonth;

  if (isPeriodAktif && activePeriode) {
    return (
      <div className="bg-white rounded-xl border border-gray-200/80 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-wider uppercase bg-teal-50 text-teal-800 border border-teal-200/80 px-2 py-0.5 rounded-md">
                Periode Pelayanan
              </span>
              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md">
                AKTIF (BULAN INI)
              </span>
            </div>
            <h3 className="text-base font-extrabold tracking-tight mt-1 text-gray-900">
              {activePeriode.nama}
            </h3>
            <p className="text-xs text-gray-600 font-medium mt-0.5">
              Tanggal Pelaksanaan:{" "}
              <span className="font-bold text-teal-700">
                {new Date(activePeriode.tanggal).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
              {activePeriode.catatan ? ` • ${activePeriode.catatan}` : ""}
            </p>
          </div>
        </div>

        {onOpenPeriodeModal && (
          <button
            type="button"
            onClick={onOpenPeriodeModal}
            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-lg shadow-2xs transition-all shrink-0 flex items-center gap-2 cursor-pointer"
          >
            <Settings className="w-4 h-4" /> Kelola Periode
          </button>
        )}
      </div>
    );
  }

  if (isPastPeriod && activePeriode) {
    return (
      <div
        role="status"
        className="bg-slate-50/90 dark:bg-slate-900/50 rounded-xl border border-slate-300 dark:border-slate-700 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs"
      >
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold tracking-wider uppercase bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 px-2 py-0.5 rounded-md">
                Mode Lihat Data (Read-Only)
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold tracking-tight mt-1 text-slate-900 dark:text-slate-100">
              {activePeriode.nama}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5 leading-relaxed">
              Anda sedang melihat arsip periode bulan sebelumnya. Formulir input, ubah, dan hapus data dinonaktifkan. Pilih periode bulan{" "}
              <strong>{currentMonthLabel}</strong> untuk melakukan pencatatan baru.
            </p>
          </div>
        </div>

        {onOpenPeriodeModal && (
          <button
            type="button"
            onClick={onOpenPeriodeModal}
            className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-lg shadow-2xs transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <Calendar className="w-4 h-4" /> Kembali ke Periode Aktif
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="bg-amber-50/90 dark:bg-amber-950/40 rounded-xl border border-amber-300 dark:border-amber-800/70 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs"
    >
      <div className="flex items-start sm:items-center gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/60 border border-amber-200 dark:border-amber-700 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold tracking-wider uppercase bg-amber-100 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 px-2 py-0.5 rounded-md">
              {activePeriode ? "Ganti Bulan • Periode Baru Belum Dibuat" : "Periode Belum Dibuat"}
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-extrabold tracking-tight mt-1 text-amber-950 dark:text-amber-100">
            {activePeriode
              ? `Bulan sudah berganti ke ${currentMonthLabel}`
              : `Periode Pelayanan ${currentMonthLabel} Belum Dibuat`}
          </h3>
          <p className="text-xs text-amber-800 dark:text-amber-200/90 font-medium mt-0.5 leading-relaxed">
            {activePeriode
              ? `Periode aktif saat ini masih "${activePeriode.nama}". Silakan buat periode baru untuk bulan ${currentMonthLabel} sebelum melakukan input pemeriksaan.`
              : `Silakan buat periode pelayanan untuk bulan ${currentMonthLabel} terlebih dahulu sebelum melakukan input pemeriksaan.`}
          </p>
        </div>
      </div>

      {onOpenPeriodeModal && (
        <button
          type="button"
          onClick={onOpenPeriodeModal}
          className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-2xs transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Buat Periode Baru
        </button>
      )}
    </div>
  );
}
