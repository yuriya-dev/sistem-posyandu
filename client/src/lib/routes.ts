export const MODULE_ROUTES: Record<string, string> = {
  Overview: "/overview",
  Pelayanan: "/pelayanan",
  Balita: "/balita",
  Lansia: "/lansia",
  Riwayat: "/riwayat",
  Laporan: "/laporan",
  "Manajemen Akun": "/manajemen-akun",
  Pengaturan: "/pengaturan",
  Bantuan: "/bantuan",
};

export function getModuleRoute(menu: string, patientId?: string, fromMenu?: string): string {
  const normalized = menu.toLowerCase().trim();

  if (normalized === "balita") {
    const params = new URLSearchParams();
    if (patientId) params.set("id", patientId);
    if (fromMenu && fromMenu !== "Balita") params.set("from", fromMenu);
    const qs = params.toString();
    return `/balita${qs ? `?${qs}` : ""}`;
  }

  if (normalized === "lansia") {
    const params = new URLSearchParams();
    if (patientId) params.set("id", patientId);
    if (fromMenu && fromMenu !== "Lansia") params.set("from", fromMenu);
    const qs = params.toString();
    return `/lansia${qs ? `?${qs}` : ""}`;
  }

  if (normalized === "pelayanan") {
    return patientId ? `/pelayanan?pasienId=${encodeURIComponent(patientId)}` : "/pelayanan";
  }

  if (normalized === "laporan") return "/laporan";
  if (normalized === "riwayat") return "/riwayat";
  if (normalized === "overview" || normalized === "dashboard") return "/overview";
  if (normalized === "pengaturan" || normalized === "settings") return "/pengaturan";
  if (normalized === "manajemen akun" || normalized === "manajemen-akun") return "/manajemen-akun";
  if (normalized === "bantuan" || normalized === "help") return "/bantuan";

  return MODULE_ROUTES[menu] || "/overview";
}
