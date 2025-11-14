import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import { asyncHandler } from '../middlewares/errorHandler';
import { InsuranceService } from '../services/insurance.service';

const router = Router();
const insuranceService = new InsuranceService();

router.use(authenticate);

// Insurances
router.post(
  '/',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const insurance = await insuranceService.createInsurance(req.body);
    res.status(201).json(insurance);
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const insurances = await insuranceService.getInsurances(req.query.activeOnly !== 'false');
    res.json(insurances);
  })
);

router.put(
  '/:id',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const insurance = await insuranceService.updateInsurance(req.params.id, req.body);
    res.json(insurance);
  })
);

router.delete(
  '/:id',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    await insuranceService.deleteInsurance(req.params.id);
    res.status(204).send();
  })
);

// Contracts
router.post(
  '/contracts',
  authorize('PROFESSIONAL', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const contract = await insuranceService.createContract(req.body);
    res.status(201).json(contract);
  })
);

router.get(
  '/contracts/professional/:professionalId',
  asyncHandler(async (req, res) => {
    const contracts = await insuranceService.getContracts(
      req.params.professionalId,
      req.query.insuranceId as string
    );
    res.json(contracts);
  })
);

router.put(
  '/contracts/:id',
  authorize('PROFESSIONAL', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const contract = await insuranceService.updateContract(req.params.id, req.body);
    res.json(contract);
  })
);

router.delete(
  '/contracts/:id',
  authorize('PROFESSIONAL', 'ADMIN'),
  asyncHandler(async (req, res) => {
    await insuranceService.deleteContract(req.params.id);
    res.status(204).send();
  })
);

// Reimbursement reports
router.get(
  '/reimbursement-report/:professionalId',
  asyncHandler(async (req, res) => {
    const { insuranceId, startDate, endDate } = req.query;
    const report = await insuranceService.getReimbursementReport(
      req.params.professionalId,
      insuranceId as string,
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined
    );
    res.json(report);
  })
);

export default router;
