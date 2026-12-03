import { Router } from 'express';
import { authenticate, authorize } from '../../shared/middlewares/auth.middleware';
import { authRateLimiter } from '../../shared/middlewares/rateLimit.middleware';
import { validate } from '../../shared/middlewares/validate.middleware';
import { loginSchema } from '../auth/auth.schema';
import {
  loginDev,
  getDevMe,
  listPosyandu,
  getPosyanduPreview,
  approvePosyandu,
  rejectPosyandu,
} from './dev.controller';

const router = Router();

router.post('/login', authRateLimiter, validate(loginSchema), loginDev);

router.use(authenticate, authorize('DEV'));

router.get('/me', getDevMe);
router.get('/posyandu', listPosyandu);
router.get('/posyandu/:id/preview', getPosyanduPreview);
router.patch('/posyandu/:id/approve', approvePosyandu);
router.patch('/posyandu/:id/reject', rejectPosyandu);

export default router;
