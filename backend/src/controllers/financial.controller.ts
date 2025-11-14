import { Response } from 'express';
import { z } from 'zod';
import { FinancialService } from '../services/financial.service';
import { AuthRequest } from '../middlewares/auth';
import { asyncHandler } from '../middlewares/errorHandler';

const financialService = new FinancialService();

// ============================================
// RECIBOS
// ============================================

const createReceiptSchema = z.object({
  professionalId: z.string().uuid(),
  patientName: z.string(),
  patientCpf: z.string(),
  description: z.string(),
  amount: z.number().positive(),
  issueDate: z.string().transform((val) => new Date(val)).optional(),
});

export const createReceipt = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = createReceiptSchema.parse(req.body);
    const receipt = await financialService.createReceipt(data);

    res.status(201).json(receipt);
  }
);

export const getReceipts = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { professionalId } = req.params;
    const receipts = await financialService.getReceipts(professionalId, req.query);

    res.json(receipts);
  }
);

export const updateReceiptStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { status, paymentDate } = req.body;

    const receipt = await financialService.updateReceiptStatus(
      id,
      status,
      paymentDate ? new Date(paymentDate) : undefined
    );

    res.json(receipt);
  }
);

// ============================================
// RPA
// ============================================

const createRPASchema = z.object({
  professionalId: z.string().uuid(),
  companyName: z.string(),
  companyCnpj: z.string(),
  description: z.string(),
  amount: z.number().positive(),
  issueDate: z.string().transform((val) => new Date(val)).optional(),
});

export const createRPA = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = createRPASchema.parse(req.body);
  const rpa = await financialService.createRPA(data);

  res.status(201).json(rpa);
});

export const getRPAs = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { professionalId } = req.params;
  const rpas = await financialService.getRPAs(professionalId, req.query);

  res.json(rpas);
});

export const updateRPAStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { status, paymentDate } = req.body;

    const rpa = await financialService.updateRPAStatus(
      id,
      status,
      paymentDate ? new Date(paymentDate) : undefined
    );

    res.json(rpa);
  }
);

// ============================================
// DESPESAS
// ============================================

export const createExpense = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const expense = await financialService.createExpense(req.body);

    res.status(201).json(expense);
  }
);

export const getExpenses = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { professionalId } = req.params;
    const expenses = await financialService.getExpenses(professionalId, req.query);

    res.json(expenses);
  }
);

export const updateExpense = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const expense = await financialService.updateExpense(id, req.body);

    res.json(expense);
  }
);

export const deleteExpense = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    await financialService.deleteExpense(id);

    res.status(204).send();
  }
);

// ============================================
// IMPOSTOS
// ============================================

export const calculateTaxes = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { professionalId } = req.params;
    const { referenceMonth, taxRegime } = req.body;

    const calculation = await financialService.calculateTaxes(
      professionalId,
      new Date(referenceMonth),
      taxRegime
    );

    res.json(calculation);
  }
);

export const getTaxCalculations = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { professionalId } = req.params;
    const { year } = req.query;

    const calculations = await financialService.getTaxCalculations(
      professionalId,
      year ? parseInt(year as string) : undefined
    );

    res.json(calculations);
  }
);

// ============================================
// RELATÓRIOS IR
// ============================================

export const generateIRReport = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { professionalId } = req.params;
    const { year } = req.query;

    const report = await financialService.generateIRReport(
      professionalId,
      parseInt(year as string)
    );

    res.json(report);
  }
);
