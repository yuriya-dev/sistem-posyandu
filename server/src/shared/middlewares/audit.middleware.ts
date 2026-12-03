import { Request, Response, NextFunction } from 'express';
import { auditLogService } from '../../modules/auditLog/auditLog.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function deriveActionLabel(method: string, path: string): { action: string; details: string } {
  const cleanPath = path.split('?')[0];
  const segments = cleanPath.split('/').filter(Boolean);

  let resource = 'DATA';
  if (cleanPath.includes('/pemeriksaan')) resource = 'PEMERIKSAAN';
  else if (cleanPath.includes('/balita')) resource = 'BALITA';
  else if (cleanPath.includes('/lansia')) resource = 'LANSIA';
  else if (cleanPath.includes('/periode')) resource = 'PERIODE';
  else if (cleanPath.includes('/kader')) resource = 'KADER';
  else if (cleanPath.includes('/posyandu')) resource = 'POSYANDU';
  else if (segments.length > 0) resource = segments[segments.length - 1].toUpperCase();

  const verb =
    method === 'POST'
      ? cleanPath.endsWith('/activate')
        ? 'AKTIVASI'
        : 'TAMBAH'
      : method === 'DELETE'
        ? 'HAPUS'
        : 'UBAH';

  return {
    action: `${verb}_${resource}`,
    details: `${method} ${cleanPath}`,
  };
}

/**
 * Middleware pencatat Audit Log otomatis untuk setiap aksi mutasi (POST/PUT/PATCH/DELETE)
 * yang berhasil oleh pengguna terautentikasi.
 */
export const auditActivityMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  if (!MUTATING_METHODS.has(req.method)) {
    next();
    return;
  }

  res.on('finish', () => {
    if (res.statusCode >= 400 || !req.user?.posyanduId) return;
    const url = req.originalUrl || req.url;
    // Hindari log berulang untuk penandaan baca notifikasi & endpoint owner yang sudah punya log khusus
    if (url.includes('/notifications/read') || url.includes('/api/owner/')) return;

    const { action, details } = deriveActionLabel(req.method, url);
    auditLogService
      .createLog({
        posyanduId: req.user.posyanduId,
        kaderId: req.user.userId,
        kaderNama: req.user.nama || req.user.role,
        action,
        details,
        ipAddress: req.ip,
      })
      .catch(() => {});
  });

  next();
};
