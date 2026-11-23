import {Router} from 'express';
import {staffController} from '../controllers/staff.controller';
import {validate} from '../middleware/validation';
import {requireAuth, requireRole} from '../middleware/auth';
import {authActionLimiter, authReadLimiter} from '../middleware/rateLimit';
import {createStaffDto, updateStaffDto} from '../dtos/staff.dto';

/** Shelter account management — Super Admin only. Mounted at /api/staff */
const router = Router();

router.use(requireAuth, requireRole('super_admin'));

router.get('/', authReadLimiter, staffController.list);
router.post('/', authActionLimiter, validate(createStaffDto), staffController.create);
router.patch('/:id', authActionLimiter, validate(updateStaffDto), staffController.update);
router.post('/:id/reset-password', authActionLimiter, staffController.resetPassword);

export default router;
