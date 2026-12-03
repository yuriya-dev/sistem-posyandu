"use client";

import AppShell from "../../components/AppShell";
import PelayananModule from "../../features/pelayanan/PelayananModule";

export default function PelayananPage() {
  return (
    <AppShell activeMenu="Pelayanan">
      {({ posyanduId, activePeriode, onOpenPeriodeModal, onNavigate }) => (
        <PelayananModule
          posyanduId={posyanduId}
          activePeriode={activePeriode}
          onOpenPeriodeModal={onOpenPeriodeModal}
          onNavigate={onNavigate}
        />
      )}
    </AppShell>
  );
}
