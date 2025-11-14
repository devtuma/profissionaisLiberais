import { Router } from 'express';
import * as medicalRecordController from '../controllers/medicalRecord.controller';
import { authenticate, authorize } from '../middlewares/auth';
import { auditLog } from '../middlewares/audit';

const router = Router();

router.use(authenticate);

// Medical Records
router.post(
  '/',
  authorize('PROFESSIONAL', 'ADMIN'),
  auditLog('CREATE', 'MedicalRecord'),
  medicalRecordController.create
);

router.get('/:id', medicalRecordController.findById);

router.get('/patient/:patientId', medicalRecordController.findByPatient);

router.put(
  '/:id',
  authorize('PROFESSIONAL', 'ADMIN'),
  auditLog('UPDATE', 'MedicalRecord'),
  medicalRecordController.update
);

// Templates
router.post(
  '/templates/professional/:professionalId',
  authorize('PROFESSIONAL', 'ADMIN'),
  medicalRecordController.createTemplate
);

router.get(
  '/templates/professional/:professionalId',
  medicalRecordController.getTemplates
);

router.put(
  '/templates/:id',
  authorize('PROFESSIONAL', 'ADMIN'),
  medicalRecordController.updateTemplate
);

router.delete(
  '/templates/:id',
  authorize('PROFESSIONAL', 'ADMIN'),
  medicalRecordController.deleteTemplate
);

export default router;
