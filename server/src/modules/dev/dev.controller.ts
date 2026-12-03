import { Request, Response, NextFunction } from 'express';
import { devService } from './dev.service';

export const loginDev = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await devService.login(req.body);
    res.json({ success: true, message: 'Login Developer berhasil', data });
  } catch (err) {
    next(err);
  }
};

export const getDevMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await devService.getMe(req.user!.userId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

export const listPosyandu = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await devService.listPosyandu();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

export const getPosyanduPreview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await devService.getPosyanduPreview(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

export const approvePosyandu = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await devService.updatePosyanduStatus(String(req.params.id), 'APPROVED');
    res.json({ success: true, message: `Posyandu ${data.nama} berhasil di-ACC`, data });
  } catch (err) {
    next(err);
  }
};

export const rejectPosyandu = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await devService.updatePosyanduStatus(String(req.params.id), 'REJECTED');
    res.json({ success: true, message: `Posyandu ${data.nama} ditolak`, data });
  } catch (err) {
    next(err);
  }
};
