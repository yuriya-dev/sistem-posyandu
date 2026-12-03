"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AppShell from "../../components/AppShell";
import BalitaModule from "../../features/balita/BalitaModule";
import { getModuleRoute } from "../../lib/routes";

function getBackLabel(fromMenu: string | null): string {
  if (!fromMenu) return "Kembali ke Daftar Balita";
  if (fromMenu === "Overview") return "Kembali ke Dashboard";
  if (fromMenu === "Laporan") return "Kembali ke Laporan Rekapan";
  if (fromMenu === "Riwayat") return "Kembali ke Riwayat";
  if (fromMenu === "Pelayanan") return "Kembali ke Pelayanan";
  return `Kembali ke ${fromMenu}`;
}

function BalitaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("id") || undefined;
  const fromMenu = searchParams.get("from");

  return (
    <AppShell activeMenu="Balita">
      {({ posyanduId, activePeriode, searchQuery }) => (
        <BalitaModule
          key={`balita-${selectedId || "list"}`}
          posyanduId={posyanduId}
          activePeriode={activePeriode}
          searchQuery={searchQuery}
          selectedId={selectedId}
          onBack={() => {
            if (fromMenu) {
              router.push(getModuleRoute(fromMenu));
            } else {
              router.push("/balita");
            }
          }}
          backLabel={getBackLabel(fromMenu)}
        />
      )}
    </AppShell>
  );
}

export default function BalitaPage() {
  return (
    <Suspense fallback={null}>
      <BalitaContent />
    </Suspense>
  );
}
