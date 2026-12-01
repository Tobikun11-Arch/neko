import Router from 'express';
import authRoutes from './auth.routes';
import staffRoutes from './staff.routes';
import superAdminRoutes from './superAdmin.routes';
import shelterRoutes from './shelter.routes';
import guardianRoutes from './guardian.routes';
import donationRoutes from './donation.routes';
import notificationRoutes from './notification.routes';
import {animalController} from '../controllers/animal.controller';
import {apiLimiter} from '../middleware/rateLimit';
import {createHandler} from 'graphql-http/lib/use/express';
import {schema, rootValue} from '../graphql/schema';

const router = Router();

router.use('/auth', authRoutes);
router.use('/staff', staffRoutes);
router.use('/super-admin', superAdminRoutes);
router.use('/shelter', shelterRoutes);
router.use('/guardian', guardianRoutes);
router.use('/donations', donationRoutes);
router.use('/notifications', notificationRoutes);

// Public site (no account needed)
// GraphQL: read-only queries for the homepage and animal pages (POST, or GET ?query=)
router.all('/graphql', apiLimiter, createHandler({schema, rootValue}));
router.get('/animals', apiLimiter, animalController.listPublic);
router.get('/animals/:id', apiLimiter, animalController.publicDetail);

export default router;
