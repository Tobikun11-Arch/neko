import {Router} from 'express';
import {authController} from '../controllers/auth.controller';
import {validate} from '../middleware/validation';
import {
  registerDto,
  resendVerificationDto,
  verifyDto,
  loginDto,
  googleLoginDto,
  refreshDto,
  forgotPasswordDto,
  resetPasswordDto,
  resendResetCodeDto,
  changePasswordDto
} from '../dtos/auth.dto';
import {
  authLimiter,
  authActionLimiter,
  authReadLimiter,
  uploadLimiter
} from '../middleware/rateLimit';
import {requireAuth} from '../middleware/auth';
import {animalPhotoUpload} from '../middleware/upload';
import {issueCsrfToken} from '../middleware/csrf';

const router = Router();

router.post(
  '/register',
  authLimiter,
  validate(registerDto),
  authController.register
);
router.post('/verify', authLimiter, validate(verifyDto), authController.verify);
router.post(
  '/resend-verification',
  authLimiter,
  validate(resendVerificationDto),
  authController.resendVerification
);
router.post('/login', authLimiter, validate(loginDto), authController.login);
router.post('/google', authLimiter, validate(googleLoginDto), authController.google);

router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordDto),
  authController.forgotPassword
);
router.post(
  '/verify-reset-code',
  authLimiter,
  validate(verifyDto),
  authController.verifyResetCode
);
router.post(
  '/resend-reset-code',
  authLimiter,
  validate(resendResetCodeDto),
  authController.resendResetCode
);
router.post(
  '/reset-password',
  authLimiter,
  validate(resetPasswordDto),
  authController.resetPassword
);

router.post(
  '/refresh',
  authActionLimiter,
  validate(refreshDto),
  authController.refresh
);
router.post('/logout', authActionLimiter, authController.logout);
router.put(
  '/password',
  authActionLimiter,
  requireAuth,
  validate(changePasswordDto),
  authController.changePassword
);
router.get('/csrf', authActionLimiter, issueCsrfToken);

router.get('/me', authReadLimiter, requireAuth, authController.me);

// Profile photo for every account type (multipart field "photo": JPG, PNG or WEBP, up to 5 MB)
router.put('/avatar', uploadLimiter, requireAuth, animalPhotoUpload, authController.setAvatar);
router.delete('/avatar', uploadLimiter, requireAuth, authController.setAvatar);

export default router;
