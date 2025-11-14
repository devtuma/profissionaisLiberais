import { Router } from 'express';
import authRoutes from './auth.routes';
import appointmentRoutes from './appointment.routes';
import medicalRecordRoutes from './medicalRecord.routes';
import financialRoutes from './financial.routes';
import insuranceRoutes from './insurance.routes';
import documentRoutes from './document.routes';
import councilRoutes from './council.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/medical-records', medicalRecordRoutes);
router.use('/financial', financialRoutes);
router.use('/insurances', insuranceRoutes);
router.use('/documents', documentRoutes);
router.use('/councils', councilRoutes);

export default router;
