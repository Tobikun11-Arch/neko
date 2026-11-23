import {Router, Request, Response, NextFunction} from 'express';
import {requireAuth} from '../middleware/auth';
import {validate} from '../middleware/validation';
import {apiLimiter, uploadLimiter} from '../middleware/rateLimit';
import {guardianDocumentsUpload} from '../middleware/upload';
import {guardianController} from '../controllers/guardian.controller';
import {applyDto, guardianProfileDto} from '../dtos/adoption.dto';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';

function requirePetGuardian(req: Request, _res: Response, next: NextFunction) {
  if (req.auth?.type !== 'user') {
    return next(new ApiError(403, ErrorCodes.FORBIDDEN, 'Pet Guardian accounts only'));
  }
  next();
}

/** The signed-in Pet Guardian's own data. Mounted at /api/guardian */
const router = Router();
router.use(apiLimiter, requireAuth, requirePetGuardian);

router.get('/profile', guardianController.profile);
router.put('/profile', validate(guardianProfileDto), guardianController.updateProfile);
router.post('/verification', uploadLimiter, guardianDocumentsUpload, guardianController.submitVerification);
router.get('/documents/:kind', guardianController.document);

router.get('/applications', guardianController.applications);
router.post('/applications', validate(applyDto), guardianController.apply);
router.post('/applications/:id/withdraw', guardianController.withdraw);

export default router;
