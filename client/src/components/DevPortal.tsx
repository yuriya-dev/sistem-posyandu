"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CheckCircle,
  XCircle,
  Clock,
  Buildings,
  Users,
  Heartbeat,
  Baby,
  MagnifyingGlass,
  SignOut,
  Sun,
  Moon,
  CircleNotch,
  ShieldCheck,
  Eye,
  Calendar,
} from "@phosphor-icons/react";
import toast from "react-hot-toast";
import {
  devApi,
  DevPosyanduItem,
  DevPosyanduPreview,
  PosyanduStatus,
} from "../lib/api";
import Modal from "./Modal";

interface DevPortalProps {
  userName: string;
  resolvedTheme: string;
  onToggleTheme: () => void;
  onLogout: () => void;
}

const STATUS_BADGE: Record<PosyanduStatus, { label: string; className: string }> = {
  PENDING: {
    label: "Menunggu ACC",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  },
  APPROVED: {
    label: "Disetujui",
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  },
  REJECTED: {
    label: "Ditolak",
    className: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border-rose-200 dark:border-rose-800",
  },
};

export default function DevPortal({
  userName,
  resolvedTheme,
  onToggleTheme,
  onLogout,
}: DevPortalProps) {
  const [items, setItems] = useState<DevPosyanduItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<"ALL" | PosyanduStatus>("ALL");
  const [search, setSearch] = useState("");

  // Preview Modal State
  const [previewTarget, setPreviewTarget] = useState<DevPosyanduItem | null>(null);
  const [previewData, setPreviewData] = useState<DevPosyanduPreview | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewTab, setPreviewTab] = useState<"ringkasan" | "balita" | "lansia">("ringkasan");

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await devApi.listPosyandu();
      setItems(res.data || []);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat daftar Posyandu");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenPreview = async (item: DevPosyanduItem) => {
    setPreviewTarget(item);
    setPreviewTab("ringkasan");
    setPreviewData(null);
    setIsPreviewLoading(true);
    try {
      const res = await devApi.previewPosyandu(item.id);
      if (res.data) {
        setPreviewData(res.data);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal memuat preview data Posyandu");
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleApprove = async (item: DevPosyanduItem) => {
    setBusyId(item.id);
    try {
      await devApi.approvePosyandu(item.id);
      toast.success(`Posyandu "${item.nama}" berhasil di-ACC`);
      setItems((prev) => prev.map((p) => (p.id === item.id ? { ...p, status: "APPROVED" } : p)));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal menyetujui Posyandu");
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (item: DevPosyanduItem) => {
    setBusyId(item.id);
    try {
      await devApi.rejectPosyandu(item.id);
      toast.success(`Posyandu "${item.nama}" ditolak`);
      setItems((prev) => prev.map((p) => (p.id === item.id ? { ...p, status: "REJECTED" } : p)));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal menolak Posyandu");
    } finally {
      setBusyId(null);
    }
  };

  const counts = {
    ALL: items.length,
    PENDING: items.filter((i) => i.status === "PENDING").length,
    APPROVED: items.filter((i) => i.status === "APPROVED").length,
    REJECTED: items.filter((i) => i.status === "REJECTED").length,
  };

  const filteredItems = items.filter((item) => {
    if (filterStatus !== "ALL" && item.status !== filterStatus) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.nama.toLowerCase().includes(q) ||
      item.desa.toLowerCase().includes(q) ||
      item.kecamatan.toLowerCase().includes(q) ||
      (item.owner?.nama.toLowerCase().includes(q) ?? false) ||
      (item.owner?.email.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-6 h-6" weight="duotone" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight">Portal Developer SIIP</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monitoring Data &amp; Persetujuan Posyandu • Masuk sebagai{" "}
                <span className="font-semibold text-teal-700 dark:text-teal-400">{userName}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              title="Ubah tema"
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="w-5 h-5 text-amber-400" weight="duotone" />
              ) : (
                <Moon className="w-5 h-5 text-slate-600" weight="duotone" />
              )}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 text-sm font-semibold transition-colors cursor-pointer"
            >
              <SignOut className="w-4 h-4" weight="bold" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Posyandu</p>
            <p className="text-2xl font-black mt-1">{counts.ALL}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-amber-200 dark:border-amber-900/50">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Menunggu ACC</p>
            <p className="text-2xl font-black mt-1 text-amber-600 dark:text-amber-400">{counts.PENDING}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-emerald-200 dark:border-emerald-900/50">
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Disetujui</p>
            <p className="text-2xl font-black mt-1 text-emerald-600 dark:text-emerald-400">{counts.APPROVED}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-rose-200 dark:border-rose-900/50">
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">Ditolak</p>
            <p className="text-2xl font-black mt-1 text-rose-600 dark:text-rose-400">{counts.REJECTED}</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((status) => (
              <button
                type="button"
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  filterStatus === status
                    ? "bg-teal-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {status === "ALL"
                  ? `Semua (${counts.ALL})`
                  : status === "PENDING"
                  ? `Menunggu ACC (${counts.PENDING})`
                  : status === "APPROVED"
                  ? `Disetujui (${counts.APPROVED})`
                  : `Ditolak (${counts.REJECTED})`}
              </button>
            ))}
          </div>

          <div className="relative sm:w-72">
            <MagnifyingGlass className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari posyandu, desa, owner..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        {/* List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <CircleNotch className="w-8 h-8 text-teal-600 animate-spin" weight="bold" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center">
            <Buildings className="w-10 h-10 text-slate-400 mx-auto mb-3" weight="duotone" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Tidak ada data Posyandu yang sesuai filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredItems.map((item) => {
              const badge = STATUS_BADGE[item.status];
              const isBusy = busyId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-extrabold">{item.nama}</h2>
                      <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${badge.className}`}>
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Desa {item.desa}, Kec. {item.kecamatan} — {item.alamat}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-teal-600" weight="duotone" />
                        Owner: <strong>{item.owner?.nama ?? "-"}</strong> ({item.owner?.email ?? "-"})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-slate-400" weight="duotone" />
                        {new Date(item.createdAt).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <span>
                        Kader: <strong>{item.kaderCount}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Baby className="w-4 h-4 text-teal-500" weight="duotone" />
                        Balita: <strong>{item.balitaCount}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heartbeat className="w-4 h-4 text-rose-500" weight="duotone" />
                        Lansia: <strong>{item.lansiaCount}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenPreview(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4 text-teal-600" weight="bold" />
                      Preview Data
                    </button>
                    {item.status !== "APPROVED" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" weight="bold" />
                        ACC
                      </button>
                    )}
                    {item.status !== "REJECTED" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReject(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" weight="bold" />
                        Tolak
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Preview Data Posyandu (Read-Only) */}
      <Modal
        isOpen={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title={previewTarget ? `Preview Data: ${previewTarget.nama}` : "Preview Data Posyandu"}
        description={
          previewTarget
            ? `Desa ${previewTarget.desa}, Kec. ${previewTarget.kecamatan} (Mode Read-Only Developer)`
            : undefined
        }
        maxWidth="max-w-4xl"
      >
        {isPreviewLoading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <CircleNotch className="w-8 h-8 text-teal-600 animate-spin" weight="bold" />
            <p className="text-xs text-slate-500 font-medium">Memuat preview data posyandu...</p>
          </div>
        ) : !previewData ? (
          <div className="py-12 text-center text-xs text-slate-500">
            Data preview tidak tersedia.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <p className="text-[11px] text-slate-500 font-semibold">Total Kader</p>
                <p className="text-lg font-black">{previewData.summary.totalKader}</p>
              </div>
              <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800">
                <p className="text-[11px] text-teal-700 dark:text-teal-300 font-semibold">Total Balita</p>
                <p className="text-lg font-black text-teal-800 dark:text-teal-200">{previewData.summary.totalBalita}</p>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
                <p className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">Periksa Balita</p>
                <p className="text-lg font-black text-indigo-800 dark:text-indigo-200">{previewData.summary.totalPemeriksaanBalita}</p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                <p className="text-[11px] text-rose-700 dark:text-rose-300 font-semibold">Total Lansia</p>
                <p className="text-lg font-black text-rose-800 dark:text-rose-200">{previewData.summary.totalLansia}</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">Periksa Lansia</p>
                <p className="text-lg font-black text-amber-800 dark:text-amber-200">{previewData.summary.totalPemeriksaanLansia}</p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setPreviewTab("ringkasan")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  previewTab === "ringkasan"
                    ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Kader &amp; Periode
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab("balita")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  previewTab === "balita"
                    ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Data Balita ({previewData.balitas.length})
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab("lansia")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  previewTab === "lansia"
                    ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Data Lansia ({previewData.lansias.length})
              </button>
            </div>

            {/* Tab Content */}
            {previewTab === "ringkasan" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-teal-600" /> Daftar Kader ({previewData.kaders.length})
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {previewData.kaders.map((k) => (
                      <div key={k.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold">{k.nama}</p>
                          <p className="text-[11px] text-slate-500">{k.email}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          k.role === "OWNER" ? "bg-teal-100 text-teal-800" : "bg-slate-200 text-slate-700"
                        }`}>
                          {k.role === "OWNER" ? "Admin (Owner)" : "Operator"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-teal-600" /> Periode Pelayanan Terbaru
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {previewData.periodes.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">Belum ada periode pelayanan.</p>
                    ) : (
                      previewData.periodes.map((p) => (
                        <div key={p.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold">{p.nama}</p>
                            <p className="text-[11px] text-slate-500">
                              {new Date(p.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                            </p>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.status === "AKTIF" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                          }`}>
                            {p.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {previewTab === "balita" && (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl max-h-80">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase text-slate-500">
                      <th className="py-2.5 px-3">Nama Balita</th>
                      <th className="py-2.5 px-3">JK</th>
                      <th className="py-2.5 px-3">Nama Ibu</th>
                      <th className="py-2.5 px-3">Periksa Terakhir</th>
                      <th className="py-2.5 px-3">BB / TB</th>
                      <th className="py-2.5 px-3">Status Gizi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.balitas.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">Belum ada data balita.</td>
                      </tr>
                    ) : (
                      previewData.balitas.map((b) => (
                        <tr key={b.id} className="border-b border-slate-100 dark:border-slate-800 last:border-b-0">
                          <td className="py-2.5 px-3 font-bold">{b.nama}</td>
                          <td className="py-2.5 px-3">{b.jenisKelamin}</td>
                          <td className="py-2.5 px-3 text-slate-500">{b.namaIbu}</td>
                          <td className="py-2.5 px-3">
                            {b.latestExam
                              ? new Date(b.latestExam.tanggalPeriksa).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
                              : "-"}
                          </td>
                          <td className="py-2.5 px-3">
                            {b.latestExam ? `${b.latestExam.beratBadan} kg / ${b.latestExam.tinggiBadan} cm` : "-"}
                          </td>
                          <td className="py-2.5 px-3">
                            {b.latestExam ? (
                              <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-semibold text-[11px]">
                                BB/U: {b.latestExam.statusBbU} • TB/U: {b.latestExam.statusTbU}
                              </span>
                            ) : (
                              <span className="text-slate-400">Belum periksa</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {previewTab === "lansia" && (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl max-h-80">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase text-slate-500">
                      <th className="py-2.5 px-3">Nama Lansia</th>
                      <th className="py-2.5 px-3">JK</th>
                      <th className="py-2.5 px-3">RT/RW</th>
                      <th className="py-2.5 px-3">Periksa Terakhir</th>
                      <th className="py-2.5 px-3">Tekanan Darah</th>
                      <th className="py-2.5 px-3">GDS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.lansias.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">Belum ada data lansia.</td>
                      </tr>
                    ) : (
                      previewData.lansias.map((l) => (
                        <tr key={l.id} className="border-b border-slate-100 dark:border-slate-800 last:border-b-0">
                          <td className="py-2.5 px-3 font-bold">{l.nama}</td>
                          <td className="py-2.5 px-3">{l.jenisKelamin}</td>
                          <td className="py-2.5 px-3 text-slate-500">{l.rtRw}</td>
                          <td className="py-2.5 px-3">
                            {l.latestExam
                              ? new Date(l.latestExam.tanggalPeriksa).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
                              : "-"}
                          </td>
                          <td className="py-2.5 px-3">
                            {l.latestExam ? `${l.latestExam.tekananDarahSistol}/${l.latestExam.tekananDarahDiastol} mmHg` : "-"}
                          </td>
                          <td className="py-2.5 px-3">
                            {l.latestExam ? `${l.latestExam.gulaDarahSewaktu} mg/dL` : "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
