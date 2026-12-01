import {Router} from 'express';
import {requireAuth} from '../middleware/auth';
import {apiLimiter} from '../middleware/rateLimit';
import {validate} from '../middleware/validation';
import {markReadDto} from '../dtos/notification.dto';
import {notificationController} from '../controllers/notification.controller';

/** The signed-in account's bell (guardians and shelter accounts). Mounted at /api/notifications */
const router = Router();
router.use(apiLimiter, requireAuth);

router.get('/', notificationController.list);
router.post('/read', validate(markReadDto), notificationController.markRead);

export default router;
