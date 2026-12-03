import { Request, Response, NextFunction } from 'express';

/**
 * Global error handler middleware.
 * Harus didaftarkan sebagai middleware terakhir di app.ts.
 */
export const errorHandler = (
  err: Error & { statusCode?: number },
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  const statusCode =
    err.statusCode && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  if (statusCode >= 500) {
    console.error(`[${new Date().toISOString()}] ERROR:`, err.stack);
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode < 500 ? err.message : 'Terjadi kesalahan pada server',
    ...(process.env.NODE_ENV === 'development' && statusCode >= 500 && { error: err.message }),
  });
};

/**
 * 404 Not Found handler untuk route yang tidak terdaftar.
 */
export const notFound = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} tidak ditemukan`,
  });
};
