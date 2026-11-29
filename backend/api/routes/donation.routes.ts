import {Router} from 'express';
import {optionalAuth, requireAuth} from '../middleware/auth';
import {requireDepartment} from '../middleware/department';
import {validate} from '../middleware/validation';
import {apiLimiter, authActionLimiter, uploadLimiter} from '../middleware/rateLimit';
import {animalPhotoUpload} from '../middleware/upload';
import {donationController} from '../controllers/donation.controller';
import {createCampaignDto, createDonationDto, updateCampaignDto} from '../dtos/donation.dto';

/** Donations. Mounted at /api/donations. */
const router = Router();

// Public: anyone can give, no account needed
router.get('/campaigns/public', apiLimiter, donationController.listPublic);
router.post('/', authActionLimiter, optionalAuth, validate(createDonationDto), donationController.start);

// Pet Guardian: their own giving history
router.get('/mine', apiLimiter, requireAuth, donationController.mine);
router.get('/:id/status', apiLimiter, donationController.status);

// Called by Xendit's server: CSRF-exempt, checked with the callback token instead
router.post('/webhook/xendit', donationController.xenditWebhook);

// Shelter: Donations department, Admins and the Super Admin
const donations = [apiLimiter, requireAuth, requireDepartment('donations')];
router.get('/campaigns', ...donations, donationController.list);
router.get('/campaigns/:id', ...donations, donationController.detail);
// multipart with an optional "photo" file (JSON also works, e.g. closing a fundraiser)
router.post('/campaigns', uploadLimiter, ...donations, animalPhotoUpload, validate(createCampaignDto), donationController.create);
router.patch('/campaigns/:id', uploadLimiter, ...donations, animalPhotoUpload, validate(updateCampaignDto), donationController.update);

export default router;
