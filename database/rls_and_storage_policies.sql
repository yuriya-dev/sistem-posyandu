-- =============================================================================
-- POSYANDU — Supabase Row Level Security (RLS) & Storage Security Policies
-- =============================================================================
-- 1. Mengaktifkan Row Level Security (RLS) pada seluruh tabel di schema `public`.
--    Dengan RLS aktif dan tanpa policy permisif untuk role `anon`, akses langsung
--    melalui Supabase Data API (PostgREST) oleh klien publik (`anon`) ditolak.
--    Backend Express + Prisma tetap berjalan normal melalui koneksi `postgres` / `service_role`.
-- 2. Memastikan tidak ada bucket Supabase Storage yang bersifat public.
-- =============================================================================

-- Aktifkan RLS pada seluruh tabel aplikasi
ALTER TABLE public.posyandu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kader ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.balita ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pemeriksaan_balita ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lansia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pemeriksaan_lansia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.periode_pelayanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dev_user ENABLE ROW LEVEL SECURITY;

-- Cabut akses langsung dari role anon (PostgREST public)
REVOKE ALL ON TABLE
  public.posyandu,
  public.kader,
  public.balita,
  public.pemeriksaan_balita,
  public.lansia,
  public.pemeriksaan_lansia,
  public.notification,
  public.audit_log,
  public.periode_pelayanan,
  public.dev_user
FROM anon;

-- Policy isolasi tenant berbasis posyandu_id untuk role `authenticated` (jika Supabase Auth digunakan)
-- KADER/OWNER hanya dapat mengakses baris milik posyandu_id yang sesuai dengan JWT claim.
DROP POLICY IF EXISTS "tenant_isolation_posyandu" ON public.posyandu;
CREATE POLICY "tenant_isolation_posyandu" ON public.posyandu
  FOR SELECT TO authenticated
  USING (id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''));

DROP POLICY IF EXISTS "tenant_isolation_kader" ON public.kader;
CREATE POLICY "tenant_isolation_kader" ON public.kader
  FOR ALL TO authenticated
  USING (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''))
  WITH CHECK (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''));

DROP POLICY IF EXISTS "tenant_isolation_balita" ON public.balita;
CREATE POLICY "tenant_isolation_balita" ON public.balita
  FOR ALL TO authenticated
  USING (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''))
  WITH CHECK (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''));

DROP POLICY IF EXISTS "tenant_isolation_pemeriksaan_balita" ON public.pemeriksaan_balita;
CREATE POLICY "tenant_isolation_pemeriksaan_balita" ON public.pemeriksaan_balita
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.balita b
      WHERE b.id = pemeriksaan_balita.balita_id
        AND b.posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', '')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.balita b
      WHERE b.id = pemeriksaan_balita.balita_id
        AND b.posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', '')
    )
  );

DROP POLICY IF EXISTS "tenant_isolation_lansia" ON public.lansia;
CREATE POLICY "tenant_isolation_lansia" ON public.lansia
  FOR ALL TO authenticated
  USING (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''))
  WITH CHECK (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''));

DROP POLICY IF EXISTS "tenant_isolation_pemeriksaan_lansia" ON public.pemeriksaan_lansia;
CREATE POLICY "tenant_isolation_pemeriksaan_lansia" ON public.pemeriksaan_lansia
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.lansia l
      WHERE l.id = pemeriksaan_lansia.lansia_id
        AND l.posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', '')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.lansia l
      WHERE l.id = pemeriksaan_lansia.lansia_id
        AND l.posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', '')
    )
  );

DROP POLICY IF EXISTS "tenant_isolation_notification" ON public.notification;
CREATE POLICY "tenant_isolation_notification" ON public.notification
  FOR ALL TO authenticated
  USING (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''))
  WITH CHECK (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''));

DROP POLICY IF EXISTS "tenant_isolation_audit_log" ON public.audit_log;
CREATE POLICY "tenant_isolation_audit_log" ON public.audit_log
  FOR SELECT TO authenticated
  USING (
    posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', '')
    AND COALESCE(auth.jwt() ->> 'role', '') = 'OWNER'
  );

DROP POLICY IF EXISTS "tenant_isolation_periode" ON public.periode_pelayanan;
CREATE POLICY "tenant_isolation_periode" ON public.periode_pelayanan
  FOR ALL TO authenticated
  USING (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''))
  WITH CHECK (posyandu_id::text = COALESCE(auth.jwt() ->> 'posyanduId', ''));

-- Pastikan tidak ada Supabase Storage bucket yang bersifat public
UPDATE storage.buckets SET public = false WHERE public = true;
