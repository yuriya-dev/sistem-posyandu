"use client";

import { useState, useEffect, FormEvent } from "react";
import { CircleNotch, ShieldCheck, Eye, EyeSlash } from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { useTheme } from "../../contexts/ThemeContext";
import { devApi, DevInfo, getDevToken, removeDevToken, setDevToken } from "../../lib/api";
import DevPortal from "../../components/DevPortal";

export default function DevPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const [devUser, setDevUser] = useState<DevInfo | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getDevToken();
    if (!token) {
      setIsChecking(false);
      return;
    }

    devApi
      .me()
      .then((res) => {
        if (res.data) {
          setDevUser(res.data);
        } else {
          removeDevToken();
        }
      })
      .catch(() => {
        removeDevToken();
      })
      .finally(() => {
        setIsChecking(false);
      });
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await devApi.login(emailOrUsername, password);
      if (res.data?.token && res.data?.dev) {
        setDevToken(res.data.token);
        setDevUser(res.data.dev);
        toast.success(`Selamat datang, ${res.data.dev.nama}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Email/username atau password salah");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    removeDevToken();
    setDevUser(null);
    setPassword("");
    toast.success("Berhasil keluar dari Portal Developer");
  };

  if (isChecking) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <CircleNotch className="w-8 h-8 text-teal-600 animate-spin" weight="bold" />
          <p className="text-sm text-slate-500 font-medium">Memuat Portal Developer...</p>
        </div>
      </div>
    );
  }

  if (devUser) {
    return (
      <DevPortal
        userName={devUser.nama}
        resolvedTheme={resolvedTheme}
        onToggleTheme={() => {
          const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
          setTheme(nextTheme);
          toast.success(nextTheme === "dark" ? "Mode Gelap diaktifkan" : "Mode Terang diaktifkan");
        }}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 px-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-6 h-6" weight="duotone" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Portal Developer</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Masuk untuk monitoring data &amp; ACC Posyandu SIIP
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Email atau Username Developer
            </label>
            <input
              required
              type="text"
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              placeholder="dev@siip.id"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                required
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting && <CircleNotch className="w-4 h-4 animate-spin" weight="bold" />}
            Masuk ke Portal Developer
          </button>
        </form>
      </div>
    </div>
  );
}
