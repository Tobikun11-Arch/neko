import Router from 'express';
import authRoutes from './auth.routes';
import staffRoutes from './staff.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/staff', staffRoutes);

export default router;
