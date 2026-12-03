"use client";

import { useState, useEffect } from "react";
import {
  Building2,
  Save,
  UserCheck2,
  ALargeSmall,
  Minus,
  Plus,
  CheckCircle2,
  User,
  Lock,
  Palette,
  Shield,
  ChevronRight,
  Eye,
  EyeOff,
  Database,
  Download,
  Sun,
  Moon,
  Monitor,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useFontSize, FontSizeLevel } from "../../contexts/FontSizeContext";
import { useTheme } from "../../contexts/ThemeContext";
import { useAuth } from "../../contexts/AuthContext";
import PageHelmet from "../../components/PageHelmet";
import Modal from "../../components/Modal";
import { authApi, posyanduApi, ownerApi, AuditLogItem } from "../../lib/api";
import toast from "react-hot-toast";

// ─── Types ────────────────────────────────────────────────
type SettingSection =
  | "profil"
  | "akun"
  | "tampilan"
  | "data";

interface NavItem {
  id: SettingSection;
  label: string;
  description: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}

// ─── Font size config ─────────────────────────────────────
const fontSizeLevels: {
  level: FontSizeLevel;
  label: string;
  description: string;
}[] = [
  { level: "kecil", label: "Kecil", description: "Tampilan lebih padat" },
  { level: "normal", label: "Normal", description: "Ukuran standar" },
  { level: "besar", label: "Besar", description: "Lebih mudah dibaca" },
  { level: "sangat-besar", label: "Sangat Besar", description: "Untuk penglihatan kurang jelas" },
];

// ─── Sidebar nav items ────────────────────────────────────
const navItems: NavItem[] = [
  {
    id: "profil",
    label: "Profil Posyandu",
    description: "Nama, lokasi & alamat",
    icon: Building2,
    color: "text-teal-600",
    bgColor: "bg-teal-500/10",
  },
  {
    id: "akun",
    label: "Akun & Keamanan",
    description: "Password & profil kader",
    icon: Lock,
    color: "text-blue-600",
    bgColor: "bg-blue-500/10",
  },
  {
    id: "tampilan",
    label: "Tampilan",
    description: "Ukuran teks & tema",
    icon: Palette,
    color: "text-violet-600",
    bgColor: "bg-violet-500/10",
  },
  {
    id: "data",
    label: "Data & Privasi",
    description: "Backup & ekspor data",
    icon: Database,
    color: "text-rose-600",
    bgColor: "bg-rose-500/10",
  },
];

// ═══════════════════════════════════════════════════════════
// SECTION COMPONENTS
// ═══════════════════════════════════════════════════════════

// ─── Profil Posyandu ──────────────────────────────────────
function ProfilSection() {
  const { user, posyanduId, updateUser } = useAuth();
  const [posyanduNama, setPosyanduNama] = useState(user?.posyandu?.nama || "");
  const [posyanduDesa, setPosyanduDesa] = useState("");
  const [posyanduKecamatan, setPosyanduKecamatan] = useState("");
  const [posyanduAlamat, setPosyanduAlamat] = useState("");
  const [savingPosyandu, setSavingPosyandu] = useState(false);
  const [posyanduNotice, setPosyanduNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    if (!posyanduId) return;
    posyanduApi
      .getById(posyanduId)
      .then((res) => {
        if (res.success && res.data) {
          setPosyanduNama(res.data.nama);
          setPosyanduDesa(res.data.desa || "");
          setPosyanduKecamatan(res.data.kecamatan || "");
          setPosyanduAlamat(res.data.alamat || "");
        }
      })
      .catch((err) => console.error("Gagal mengambil data posyandu:", err));
  }, [posyanduId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPosyanduNotice(null);
    if (!posyanduId) return;

    if (!posyanduNama.trim() || !posyanduDesa.trim() || !posyanduKecamatan.trim()) {
      setPosyanduNotice({ type: "error", message: "Nama Posyandu, Desa, dan Kecamatan wajib diisi." });
      return;
    }

    try {
      setSavingPosyandu(true);
      const res = await posyanduApi.update(posyanduId, {
        nama: posyanduNama.trim(),
        desa: posyanduDesa.trim(),
        kecamatan: posyanduKecamatan.trim(),
        alamat: posyanduAlamat.trim(),
      });

      if (res.success && res.data) {
        updateUser({ posyandu: { id: posyanduId, nama: res.data.nama } });
        setPosyanduNotice({ type: "success", message: "Informasi Posyandu berhasil disimpan!" });
        toast.success("Informasi Posyandu berhasil disimpan!");
      }
    } catch (err: any) {
      const msg = err.message || "Gagal menyimpan data posyandu.";
      setPosyanduNotice({ type: "error", message: msg });
      toast.error(msg);
    } finally {
      setSavingPosyandu(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={Building2}
        iconColor="text-teal-600"
        iconBg="bg-teal-500/10"
        title="Profil Posyandu"
        subtitle="Kelola informasi dan lokasi administratif posyandu Anda."
      />

      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <form onSubmit={handleSave} className="space-y-5">
          {posyanduNotice && (
            <div
              className={`p-3 rounded-xl text-sm font-semibold flex items-center gap-2 border ${
                posyanduNotice.type === "success"
                  ? "bg-green-50 text-green-700 border-green-100"
                  : "bg-red-50 text-red-700 border-red-100"
              }`}
            >
              {posyanduNotice.type === "success" ? (
                <UserCheck2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              {posyanduNotice.message}
            </div>
          )}

          <FormField label="Nama Posyandu">
            <input
              type="text"
              value={posyanduNama}
              onChange={(e) => setPosyanduNama(e.target.value)}
              disabled={user?.role !== "OWNER"}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-teal-400 focus:bg-white disabled:opacity-60 transition-all"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Desa / Kelurahan">
              <input
                type="text"
                value={posyanduDesa}
                onChange={(e) => setPosyanduDesa(e.target.value)}
                disabled={user?.role !== "OWNER"}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-teal-400 focus:bg-white disabled:opacity-60 transition-all"
              />
            </FormField>
            <FormField label="Kecamatan">
              <input
                type="text"
                value={posyanduKecamatan}
                onChange={(e) => setPosyanduKecamatan(e.target.value)}
                disabled={user?.role !== "OWNER"}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-teal-400 focus:bg-white disabled:opacity-60 transition-all"
              />
            </FormField>
          </div>

          <FormField label="Alamat Jalan / RT / RW">
            <textarea
              rows={3}
              value={posyanduAlamat}
              onChange={(e) => setPosyanduAlamat(e.target.value)}
              disabled={user?.role !== "OWNER"}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-teal-400 focus:bg-white disabled:opacity-60 transition-all resize-none"
            />
          </FormField>

          {user?.role === "OWNER" && (
            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingPosyandu}
                className="px-5 py-2.5 bg-teal-500 hover:bg-teal-600 text-white text-sm font-bold rounded-xl shadow-md shadow-teal-500/20 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {savingPosyandu ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" /> Simpan Perubahan
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      </div>

      <div className="bg-teal-50/60 border border-teal-100 rounded-xl p-4 flex gap-3">
        <Shield className="w-5 h-5 text-teal-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-teal-800">Data Terverifikasi</p>
          <p className="text-xs text-teal-600 mt-0.5 leading-relaxed">
            Informasi posyandu Anda sudah terdaftar dan aktif di sistem. Perubahan akan langsung berlaku setelah disimpan.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Akun & Keamanan ──────────────────────────────────────
function AkunSection() {
  const { user, updateUser } = useAuth();
  const [namaKader, setNamaKader] = useState(user?.nama || "");
  const [usernameKader, setUsernameKader] = useState(user?.username || "");
  const [emailKader, setEmailKader] = useState(user?.email || "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOldPw, setShowOldPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    if (user) {
      setNamaKader(user.nama);
      setUsernameKader(user.username || "");
      setEmailKader(user.email);
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);

    if (!namaKader.trim() || !emailKader.trim()) {
      setProfileNotice({ type: "error", message: "Nama dan Email wajib diisi." });
      return;
    }

    const isChangingPassword = Boolean(
      oldPassword.trim() || newPassword.trim() || confirmPassword.trim()
    );

    if (isChangingPassword) {
      if (!oldPassword.trim()) {
        setProfileNotice({ type: "error", message: "Password lama wajib diisi untuk mengganti kata sandi." });
        return;
      }
      if (!newPassword.trim() || newPassword.trim().length < 6) {
        setProfileNotice({ type: "error", message: "Password baru minimal 6 karakter." });
        return;
      }
      if (newPassword !== confirmPassword) {
        setProfileNotice({ type: "error", message: "Konfirmasi password baru tidak cocok." });
        return;
      }
    }

    try {
      setSavingProfile(true);
      const res = await authApi.updateProfile({
        nama: namaKader.trim(),
        email: emailKader.trim(),
        username: usernameKader.trim(),
        ...(isChangingPassword
          ? { oldPassword: oldPassword.trim(), password: newPassword.trim() }
          : {}),
      });

      if (res.success && res.data) {
        updateUser({
          nama: res.data.nama,
          username: res.data.username,
          email: res.data.email,
        });
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setProfileNotice({ type: "success", message: "Profil dan kata sandi berhasil diperbarui!" });
        toast.success("Profil dan kata sandi berhasil diperbarui!");
      }
    } catch (err: any) {
      const msg = err.message || "Gagal memperbarui profil.";
      setProfileNotice({ type: "error", message: msg });
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const initials = namaKader
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={User}
        iconColor="text-blue-600"
        iconBg="bg-blue-500/10"
        title="Akun & Keamanan"
        subtitle="Kelola profil pribadi dan keamanan kata sandi akun Anda."
      />

      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-5">
        <h3 className="text-sm font-bold text-saas-dark flex items-center gap-2">
          <User className="w-4 h-4 text-blue-500" /> Profil Kader
        </h3>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          {profileNotice && (
            <div
              className={`p-3 rounded-xl text-sm font-semibold flex items-center gap-2 border ${
                profileNotice.type === "success"
                  ? "bg-green-50 text-green-700 border-green-100"
                  : "bg-red-50 text-red-700 border-red-100"
              }`}
            >
              {profileNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              {profileNotice.message}
            </div>
          )}

          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-blue-500/10 flex items-center justify-center font-bold text-blue-600 text-xl border-2 border-blue-100 shrink-0">
              {initials}
            </div>
            <div>
              <p className="text-sm font-bold text-saas-dark">{user?.nama}</p>
              {user?.username && (
                <p className="text-xs text-blue-600 font-semibold">@{user.username}</p>
              )}
              <p className="text-xs text-saas-muted">{user?.email}</p>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[10px] font-bold border border-teal-100">
                {user?.role === "OWNER" ? "Admin (Owner)" : "Operator"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Nama Lengkap">
              <input
                type="text"
                value={namaKader}
                onChange={(e) => setNamaKader(e.target.value)}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
                required
              />
            </FormField>

            <FormField label="Username (opsional)">
              <input
                type="text"
                value={usernameKader}
                onChange={(e) => setUsernameKader(e.target.value)}
                placeholder="Cth: siti.aminah"
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
              />
            </FormField>

            <FormField label="Alamat Email">
              <input
                type="email"
                value={emailKader}
                onChange={(e) => setEmailKader(e.target.value)}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
                required
              />
            </FormField>
          </div>

          <div className="pt-3 border-t border-gray-100 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Ganti Kata Sandi (Opsional)
              </span>
              <span className="text-[11px] text-gray-400">
                Kosongkan jika tidak ingin mengganti kata sandi
              </span>
            </div>

            <FormField label="Password Lama">
              <div className="relative">
                <input
                  type={showOldPw ? "text" : "password"}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Masukkan password lama Anda"
                  className="w-full p-3 pr-10 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowOldPw(!showOldPw)}
                  className="absolute right-3 top-3.5 text-saas-muted hover:text-saas-dark cursor-pointer"
                >
                  {showOldPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Password Baru">
                <div className="relative">
                  <input
                    type={showNewPw ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full p-3 pr-10 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw(!showNewPw)}
                    className="absolute right-3 top-3.5 text-saas-muted hover:text-saas-dark cursor-pointer"
                  >
                    {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </FormField>

              <FormField label="Konfirmasi Password Baru">
                <div className="relative">
                  <input
                    type={showConfirmPw ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password baru"
                    className="w-full p-3 pr-10 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-blue-400 focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw(!showConfirmPw)}
                    className="absolute right-3 top-3.5 text-saas-muted hover:text-saas-dark cursor-pointer"
                  >
                    {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </FormField>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white text-sm font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {savingProfile ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" /> Simpan Profil
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Tampilan ─────────────────────────────────────────────
function TampilanSection() {
  const { fontSizeLevel, setFontSizeLevel, increaseFontSize, decreaseFontSize } = useFontSize();
  const { theme, setTheme } = useTheme();
  const [fontSaveBanner, setFontSaveBanner] = useState(false);

  const handleFontChange = (level: FontSizeLevel) => {
    setFontSizeLevel(level);
    setFontSaveBanner(true);
    setTimeout(() => setFontSaveBanner(false), 2500);
  };

  const currentIndex = fontSizeLevels.findIndex((f) => f.level === fontSizeLevel);

  const themes = [
    { id: "light" as const, label: "Terang", icon: Sun },
    { id: "dark" as const, label: "Gelap", icon: Moon },
    { id: "system" as const, label: "Sistem", icon: Monitor },
  ];

  const handleThemeChange = (id: "light" | "dark" | "system") => {
    setTheme(id);
    const labels: Record<string, string> = {
      light: "Mode Terang diaktifkan",
      dark: "Mode Gelap diaktifkan",
      system: "Tema disesuaikan dengan preferensi Sistem"
    };
    toast.success(labels[id]);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={Palette}
        iconColor="text-violet-600"
        iconBg="bg-violet-500/10"
        title="Tampilan"
        subtitle="Sesuaikan tampilan aplikasi agar lebih nyaman digunakan."
      />

      {/* Ukuran Teks */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <ALargeSmall className="w-4 h-4 text-teal-700 dark:text-teal-400" /> Ukuran Teks
        </h3>

        {fontSaveBanner && (
          <div className="p-3 bg-teal-50 text-teal-800 border border-teal-200 rounded-xl text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Ukuran teks diubah ke &quot;{fontSizeLevels.find(f => f.level === fontSizeLevel)?.label}&quot;
          </div>
        )}

        {/* Preview */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-xl">
          <p className="text-[10px] text-teal-700 dark:text-teal-400 font-bold mb-2 uppercase tracking-widest">Pratinjau Teks</p>
          <p
            className="font-bold text-slate-900 dark:text-white transition-all duration-300"
            style={{ fontSize: fontSizeLevel === "kecil" ? "0.875em" : fontSizeLevel === "normal" ? "1em" : fontSizeLevel === "besar" ? "1.125em" : "1.375em" }}
          >
            Data Posyandu Terpadu
          </p>
          <p
            className="text-slate-600 dark:text-slate-400 mt-1 transition-all duration-300"
            style={{ fontSize: fontSizeLevel === "kecil" ? "0.75em" : fontSizeLevel === "normal" ? "0.875em" : fontSizeLevel === "besar" ? "1em" : "1.125em" }}
          >
            Kader dapat membaca informasi berat badan dan tensi darah dengan jelas di lapangan.
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={decreaseFontSize}
            disabled={currentIndex === 0}
            aria-label="Perkecil teks"
            className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center hover:bg-teal-50 hover:border-teal-300 hover:text-teal-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <Minus className="w-4 h-4" />
          </button>

          <div className="flex-1 flex gap-2">
            {fontSizeLevels.map((item, idx) => {
              const isActive = fontSizeLevel === item.level;
              return (
                <button
                  key={item.level}
                  onClick={() => handleFontChange(item.level)}
                  title={item.description}
                  className={`flex-1 py-2.5 rounded-xl border font-bold transition-all duration-200 ${
                    isActive
                      ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/20"
                      : "bg-white text-saas-muted border-gray-200 hover:border-violet-300 hover:text-violet-700 hover:bg-violet-50/50"
                  }`}
                  style={{ fontSize: `${0.62 + idx * 0.09}rem` }}
                >
                  A
                </button>
              );
            })}
          </div>

          <button
            onClick={increaseFontSize}
            disabled={currentIndex === fontSizeLevels.length - 1}
            aria-label="Perbesar teks"
            className="w-10 h-10 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center hover:bg-violet-50 hover:border-violet-300 hover:text-violet-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2 px-[3.25rem]">
          {fontSizeLevels.map((item) => (
            <div key={item.level} className="flex-1 text-center">
              <p className={`text-[10px] font-bold transition-colors ${fontSizeLevel === item.level ? "text-violet-600" : "text-saas-muted"}`}>
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Tema Mode */}
      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-4">
        <h3 className="text-sm font-bold text-saas-dark flex items-center gap-2">
          <Palette className="w-4 h-4 text-violet-500" /> Mode Tema
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {themes.map(({ id, label, icon: Icon }) => {
            const isActive = theme === id;
            return (
              <button
                key={id}
                onClick={() => handleThemeChange(id)}
                className={`flex flex-col items-center gap-2.5 p-4 rounded-xl border font-bold text-xs transition-all ${
                  isActive
                    ? "border-violet-600 bg-violet-500/10 text-violet-600 shadow-sm"
                    : "border-gray-200 text-saas-muted hover:border-gray-300 hover:bg-gray-50/50"
                }`}
              >
                <Icon className="w-5 h-5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Data & Privasi ───────────────────────────────────────
function DataSection() {
  const { user, posyanduId } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  // Modal Reset State
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetSuccess, setResetSuccess] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  const isOwner = user?.role === "OWNER";

  const fetchAuditLogs = () => {
    if (!posyanduId) return;
    setIsLoadingLogs(true);
    ownerApi
      .getAuditLogs(posyanduId)
      .then((res) => {
        if (res.success && res.data) {
          setAuditLogs(res.data);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoadingLogs(false));
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [posyanduId]);

  const handleDownloadBackupJson = () => {
    if (!posyanduId) return;
    setExporting(true);
    const token = localStorage.getItem("posyandu_auth_token");
    fetch(ownerApi.backupDataUrl(posyanduId), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `backup-posyandu-${posyanduId}-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch(console.error)
      .finally(() => setExporting(false));
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError("");
    setResetSuccess("");

    if (confirmText !== "RESET POSYANDU PERMANEN") {
      setResetError("Teks konfirmasi harus persis 'RESET POSYANDU PERMANEN'");
      return;
    }

    if (!ownerPassword) {
      setResetError("Masukkan password Owner Anda.");
      return;
    }

    if (!posyanduId) return;

    setIsResetting(true);
    try {
      const res = await ownerApi.resetData(posyanduId, {
        confirmText,
        password: ownerPassword,
      });

      if (res.success) {
        setResetSuccess("Semua data Posyandu telah berhasil direset secara permanen.");
        toast.success("Semua data Posyandu telah berhasil direset.");
        setConfirmText("");
        setOwnerPassword("");
        setTimeout(() => {
          setIsResetModalOpen(false);
          fetchAuditLogs();
        }, 2000);
      } else {
        const msg = res.message || "Gagal mereset data.";
        setResetError(msg);
        toast.error(msg);
      }
    } catch (err: any) {
      const msg = err.message || "Terjadi kesalahan saat mereset data.";
      setResetError(msg);
      toast.error(msg);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={Database}
        iconColor="text-rose-600"
        iconBg="bg-rose-500/10"
        title="Data & Privasi System"
        subtitle="Kelola backup sistem (.json), riwayat log aktivitas (Audit Log), dan keamanan data."
      />

      {/* Ekspor & Backup Data */}
      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 shadow-sm">
        <h3 className="text-sm font-bold text-saas-dark flex items-center gap-2">
          <Download className="w-4 h-4 text-rose-500" /> Ekspor & Backup Data Sistem (.json / Database Dump)
        </h3>
        <p className="text-sm text-saas-muted">
          Unduh backup lengkap data Posyandu (Profil, Kader, Balita, Lansia, Pemeriksaan & Notifikasi) dalam format file JSON tereksplor.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            onClick={handleDownloadBackupJson}
            disabled={exporting}
            className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {exporting ? "Mengunduh Backup..." : "Ekspor Backup Data (.json)"}
          </button>
        </div>
      </div>

      {/* Audit Log Aktivitas */}
      <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-saas-dark flex items-center gap-2">
            <Shield className="w-4 h-4 text-rose-500" /> Log Aktivitas Pengguna (Audit Log)
          </h3>
          <button
            onClick={fetchAuditLogs}
            className="text-xs font-semibold text-saas-primary hover:underline"
          >
            Refresh Log
          </button>
        </div>

        {isLoadingLogs ? (
          <p className="text-xs text-saas-muted">Memuat catatan log aktivitas...</p>
        ) : auditLogs.length === 0 ? (
          <p className="text-xs text-saas-muted">Belum ada riwayat aktivitas yang tercatat.</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs">
                <span
                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    log.action.includes("RESET")
                      ? "bg-red-500"
                      : log.action.includes("BACKUP")
                      ? "bg-blue-500"
                      : "bg-emerald-500"
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-saas-dark">{log.action}</p>
                    <span className="text-[10px] text-saas-muted">
                      {new Date(log.createdAt).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <p className="text-saas-muted text-[11px] mt-0.5">
                    Oleh: <span className="font-medium text-saas-dark">{log.kaderNama}</span> • Details: {log.details || "-"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Zona Berbahaya (Reset Data Posyandu - Owner Only) */}
      <div className="bg-red-50/60 border border-red-200/80 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600" /> Zona Berbahaya (Reset Data Posyandu)
        </h3>
        <p className="text-xs text-red-600 leading-relaxed">
          Reset data akan **menghapus secara permanen** seluruh data Balita, Lansia, Hasil Pemeriksaan, dan Notifikasi untuk Posyandu ini. Fitur ini khusus untuk akun ber-role **OWNER**.
        </p>

        {isOwner ? (
          <button
            onClick={() => {
              setConfirmText("");
              setOwnerPassword("");
              setResetError("");
              setResetSuccess("");
              setIsResetModalOpen(true);
            }}
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-2"
          >
            Reset Semua Data Posyandu
          </button>
        ) : (
          <p className="text-xs text-saas-muted italic">
            * Aksi ini terkunci dan hanya dapat dilakukan oleh pengguna ber-role OWNER.
          </p>
        )}
      </div>

      {/* Double Confirmation Modal Reset Data Posyandu */}
      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="⚠️ Reset Permanen Semua Data Posyandu"
      >
        <form onSubmit={handleResetSubmit} className="space-y-4">
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 space-y-1">
            <p className="font-bold">PERINGATAN DESTRUKTIF TIADA KEMBALI!</p>
            <p>Aksi ini akan menghapus seluruh data balita, lansia, dan rekam medis di Posyandu Anda secara permanen dari database server PostgreSQL.</p>
          </div>

          {resetError && (
            <div className="p-3 bg-red-100 border border-red-300 rounded-xl text-xs text-red-800 font-semibold">
              ⚠️ {resetError}
            </div>
          )}

          {resetSuccess && (
            <div className="p-3 bg-emerald-100 border border-emerald-300 rounded-xl text-xs text-emerald-800 font-semibold">
              ✅ {resetSuccess}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-saas-dark mb-1">
              Ketik &apos;RESET POSYANDU PERMANEN&apos; untuk konfirmasi:
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="RESET POSYANDU PERMANEN"
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-red-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-saas-dark mb-1">
              Password Akun Owner Anda:
            </label>
            <input
              type="password"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="Masukkan password Owner..."
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-red-500 focus:outline-none"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsResetModalOpen(false)}
              className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-bold text-saas-muted hover:bg-gray-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isResetting}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50"
            >
              {isResetting ? "Memproses Reset..." : "YA, RESET SEMUA DATA"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// SHARED HELPERS
// ═══════════════════════════════════════════════════════════
function SectionHeader({
  icon: Icon, iconColor, iconBg, title, subtitle,
}: {
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-center gap-3 pb-1">
      <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      <div>
        <h2 className="text-lg font-bold text-saas-dark">{title}</h2>
        <p className="text-xs text-saas-muted mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-bold text-saas-muted">{label}</label>
      {children}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// MAIN MODULE
// ═══════════════════════════════════════════════════════════
export default function PengaturanModule() {
  const [activeSection, setActiveSection] = useState<SettingSection>("profil");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const renderSection = () => {
    switch (activeSection) {
      case "profil": return <ProfilSection />;
      case "akun": return <AkunSection />;
      case "tampilan": return <TampilanSection />;
      case "data": return <DataSection />;
    }
  };

  const activeNav = navItems.find(n => n.id === activeSection)!;

  return (
    <div className="space-y-4">
      <PageHelmet
        title="Pengaturan Sistem"
        description="Konfigurasi akun profil kader, ubah kata sandi, dan preferensi tampilan."
      />
      <div>
        <h2 className="text-2xl font-bold text-saas-dark tracking-tight">Pengaturan</h2>
        <p className="text-sm text-saas-muted mt-0.5">Kelola preferensi, profil, dan konfigurasi sistem posyandu Anda.</p>
      </div>

      <button
        onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
        className="flex md:hidden w-full items-center gap-3 p-4 bg-white border border-gray-100 rounded-xl shadow-sm"
      >
        <div className={`w-9 h-9 rounded-xl ${activeNav.bgColor} flex items-center justify-center`}>
          <activeNav.icon className={`w-4 h-4 ${activeNav.color}`} />
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-bold text-saas-dark">{activeNav.label}</p>
          <p className="text-xs text-saas-muted">{activeNav.description}</p>
        </div>
        <ChevronRight className={`w-4 h-4 text-saas-muted transition-transform ${mobileSidebarOpen ? "rotate-90" : ""}`} />
      </button>

      {mobileSidebarOpen && (
        <div className="md:hidden bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveSection(item.id); setMobileSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3.5 transition-all ${
                  isActive ? "bg-gray-50" : "hover:bg-gray-50/60"
                }`}
              >
                <div className={`w-8 h-8 rounded-xl ${item.bgColor} flex items-center justify-center shrink-0`}>
                  <item.icon className={`w-4 h-4 ${item.color}`} />
                </div>
                <div className="flex-1 text-left">
                  <p className={`text-sm font-bold ${isActive ? "text-saas-dark" : "text-saas-muted"}`}>{item.label}</p>
                </div>
                {isActive && <div className="w-1.5 h-1.5 rounded-full bg-saas-primary" />}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex gap-6 items-start">
        <aside className="hidden md:flex w-60 shrink-0 flex-col bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden sticky top-6">
          {navItems.map((item, idx) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-4 transition-all relative ${
                  isActive
                    ? "bg-gray-50"
                    : "hover:bg-gray-50/60"
                } ${idx !== navItems.length - 1 ? "border-b border-gray-50" : ""}`}
              >
                {isActive && (
                  <span className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-saas-primary" />
                )}
                <div className={`w-9 h-9 rounded-xl ${item.bgColor} flex items-center justify-center shrink-0`}>
                  <item.icon className={`w-4 h-4 ${item.color}`} />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <p className={`text-sm font-bold leading-none ${isActive ? "text-saas-dark" : "text-saas-muted"}`}>
                    {item.label}
                  </p>
                  <p className="text-[11px] text-saas-muted mt-1 truncate">{item.description}</p>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 transition-colors shrink-0 ${isActive ? "text-saas-primary" : "text-gray-200"}`} />
              </button>
            );
          })}
        </aside>

        <div className="flex-1 min-w-0">
          {renderSection()}
        </div>
      </div>
    </div>
  );
}
