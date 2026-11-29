import {Router} from 'express';
import {requireAuth} from '../middleware/auth';
import {requireDepartment, requireShelter} from '../middleware/department';
import {validate} from '../middleware/validation';
import {apiLimiter, uploadLimiter} from '../middleware/rateLimit';
import {animalPhotoUpload} from '../middleware/upload';
import {animalController} from '../controllers/animal.controller';
import {shelterController} from '../controllers/shelter.controller';
import {
  applicationDecisionDto,
  applicationStepDto,
  verificationDecisionDto
} from '../dtos/adoption.dto';

/**
 * Shelter dashboards. Mounted at /api/shelter.
 * Admins and the Super Admin pass every department check; Staff only their own.
 */
const router = Router();
router.use(apiLimiter, requireAuth);

const rescue = requireDepartment('rescue');
const vet = requireDepartment('veterinary');
const adoption = requireDepartment('adoption');
const adminOnly = requireDepartment(); // no department matches, so only Admin / Super Admin

// Animals: everyone in the shelter can look; Rescue registers, Vet treats and clears
router.get('/animals', requireShelter, animalController.list);
router.get('/animals/:id', requireShelter, animalController.detail);
router.post('/animals', uploadLimiter, rescue, animalPhotoUpload, animalController.create);
router.patch('/animals/:id', uploadLimiter, rescue, animalPhotoUpload, animalController.update);
router.post('/animals/:id/medical', vet, animalController.addMedicalRecord);
router.post('/animals/:id/clearance', vet, animalController.clear);
router.delete('/animals/:id/clearance', vet, animalController.unclear);
router.post('/animals/:id/deceased', requireDepartment('rescue', 'veterinary'), animalController.markDeceased);

// Pet Guardian verification: Adoption department
router.get('/guardians', adoption, shelterController.listGuardians);
router.get('/guardians/:id', adoption, shelterController.guardianDetail);
router.post('/guardians/:id/verification', adoption, validate(verificationDecisionDto), shelterController.decideGuardian);
router.get('/guardians/:id/documents/:kind', adoption, shelterController.guardianDocument);

// Adoption applications: Adoption staff review, Admin gives the final decision
router.get('/applications', adoption, shelterController.listApplications);
router.get('/applications/:id', adoption, shelterController.applicationDetail);
router.post('/applications/:id/step', adoption, validate(applicationStepDto), shelterController.stepApplication);
router.post('/applications/:id/decision', adminOnly, validate(applicationDecisionDto), shelterController.decideApplication);
router.post('/applications/:id/complete', adoption, shelterController.completeApplication);

// Overview numbers for every shelter role; reports and XML exports for Admins
router.get('/summary', requireShelter, shelterController.summary);
// Department overview blocks and team feed: each account only gets its own departments
router.get('/dashboard', requireShelter, shelterController.dashboard);
router.get('/activity', requireShelter, shelterController.activity);
router.get('/reports/adoptions.xml', adminOnly, shelterController.adoptionsXml);
router.get('/reports/vaccinations.xml', adminOnly, shelterController.vaccinationsXml);
router.get('/reports/schema/:name.xsd', adminOnly, shelterController.schema);

export default router;
