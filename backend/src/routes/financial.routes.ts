import { Router } from 'express';
import * as financialController from '../controllers/financial.controller';
import { authenticate, authorize } from '../middlewares/auth';
import { auditLog } from '../middlewares/audit';

const router = Router();

router.use(authenticate);
router.use(authorize('PROFESSIONAL', 'ADMIN'));

// Receipts
router.post(
  '/receipts',
  auditLog('CREATE', 'Receipt'),
  financialController.createReceipt
);
router.get('/receipts/professional/:professionalId', financialController.getReceipts);
router.patch('/receipts/:id/status', financialController.updateReceiptStatus);

// RPAs
router.post('/rpas', auditLog('CREATE', 'RPA'), financialController.createRPA);
router.get('/rpas/professional/:professionalId', financialController.getRPAs);
router.patch('/rpas/:id/status', financialController.updateRPAStatus);

// Expenses
router.post(
  '/expenses',
  auditLog('CREATE', 'Expense'),
  financialController.createExpense
);
router.get('/expenses/professional/:professionalId', financialController.getExpenses);
router.put('/expenses/:id', financialController.updateExpense);
router.delete('/expenses/:id', financialController.deleteExpense);

// Taxes
router.post(
  '/taxes/calculate/:professionalId',
  financialController.calculateTaxes
);
router.get('/taxes/professional/:professionalId', financialController.getTaxCalculations);
router.get('/taxes/ir-report/:professionalId', financialController.generateIRReport);

export default router;
