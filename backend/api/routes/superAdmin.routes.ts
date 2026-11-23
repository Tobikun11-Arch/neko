import {Router} from 'express';
import {superAdminController} from '../controllers/superAdmin.controller';
import {requireAuth, requireRole} from '../middleware/auth';
import {authReadLimiter} from '../middleware/rateLimit';

/** Super Admin dashboard data. Mounted at /api/super-admin */
const router = Router();

router.use(requireAuth, requireRole('super_admin'));

router.get('/overview', authReadLimiter, superAdminController.overview);
router.get('/activity', authReadLimiter, superAdminController.activity);

export default router;
