"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CircleNotch } from "@phosphor-icons/react";
import { useAuth } from "../contexts/AuthContext";
import LoginPage from "./login/page";

export default function Home() {
  const router = useRouter();
  const { user, posyanduId, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user && posyanduId) {
      router.replace("/overview");
    }
  }, [isLoading, user, posyanduId, router]);

  if (isLoading || (user && posyanduId)) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <CircleNotch className="w-8 h-8 text-saas-primary animate-spin" weight="bold" />
          <p className="text-sm text-saas-muted font-medium">Memuat...</p>
        </div>
      </div>
    );
  }

  return <LoginPage />;
}
