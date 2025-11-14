import { Router } from 'express';
import * as appointmentController from '../controllers/appointment.controller';
import { authenticate } from '../middlewares/auth';
import { auditLog } from '../middlewares/audit';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  auditLog('CREATE', 'Appointment'),
  appointmentController.create
);

router.get('/:id', appointmentController.findById);

router.get(
  '/professional/:professionalId',
  appointmentController.findByProfessional
);

router.get(
  '/professional/:professionalId/available-slots',
  appointmentController.getAvailableSlots
);

router.get('/patient/:patientId', appointmentController.findByPatient);

router.put(
  '/:id',
  auditLog('UPDATE', 'Appointment'),
  appointmentController.update
);

router.patch(
  '/:id/status',
  auditLog('UPDATE_STATUS', 'Appointment'),
  appointmentController.updateStatus
);

router.delete(
  '/:id',
  auditLog('DELETE', 'Appointment'),
  appointmentController.remove
);

export default router;
