import prisma from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler';
import { TaxRegime, ReceiptStatus, RPAStatus } from '@prisma/client';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { format } from 'date-fns';

export class FinancialService {
  // ============================================
  // RECIBOS
  // ============================================

  async createReceipt(data: {
    professionalId: string;
    patientName: string;
    patientCpf: string;
    description: string;
    amount: number;
    issueDate?: Date;
  }) {
    // Gerar número do recibo
    const count = await prisma.receipt.count({
      where: { professionalId: data.professionalId },
    });
    const receiptNumber = `REC-${new Date().getFullYear()}-${(count + 1).toString().padStart(6, '0')}`;

    const receipt = await prisma.receipt.create({
      data: {
        ...data,
        receiptNumber,
        issueDate: data.issueDate || new Date(),
      },
      include: {
        professional: { include: { user: true } },
      },
    });

    // Gerar PDF
    const pdfPath = await this.generateReceiptPDF(receipt);
    await prisma.receipt.update({
      where: { id: receipt.id },
      data: { pdfPath },
    });

    return { ...receipt, pdfPath };
  }

  async getReceipts(professionalId: string, filters?: any) {
    const receipts = await prisma.receipt.findMany({
      where: {
        professionalId,
        ...filters,
      },
      orderBy: { issueDate: 'desc' },
    });

    return receipts;
  }

  async updateReceiptStatus(id: string, status: ReceiptStatus, paymentDate?: Date) {
    const receipt = await prisma.receipt.update({
      where: { id },
      data: {
        status,
        ...(paymentDate ? { paymentDate } : {}),
      },
    });

    return receipt;
  }

  // ============================================
  // RPA (Recibo de Pagamento Autônomo)
  // ============================================

  async createRPA(data: {
    professionalId: string;
    companyName: string;
    companyCnpj: string;
    description: string;
    amount: number;
    issueDate?: Date;
  }) {
    // Calcular INSS e IRRF
    const inss = this.calculateINSS(data.amount);
    const irrf = this.calculateIRRF(data.amount - inss);
    const netAmount = data.amount - inss - irrf;

    // Gerar número do RPA
    const count = await prisma.rPA.count({
      where: { professionalId: data.professionalId },
    });
    const rpaNumber = `RPA-${new Date().getFullYear()}-${(count + 1).toString().padStart(6, '0')}`;

    const rpa = await prisma.rPA.create({
      data: {
        ...data,
        rpaNumber,
        inss,
        irrf,
        netAmount,
        issueDate: data.issueDate || new Date(),
      },
      include: {
        professional: { include: { user: true } },
      },
    });

    // Gerar PDF
    const pdfPath = await this.generateRPAPDF(rpa);
    await prisma.rPA.update({
      where: { id: rpa.id },
      data: { pdfPath },
    });

    return { ...rpa, pdfPath };
  }

  async getRPAs(professionalId: string, filters?: any) {
    const rpas = await prisma.rPA.findMany({
      where: {
        professionalId,
        ...filters,
      },
      orderBy: { issueDate: 'desc' },
    });

    return rpas;
  }

  async updateRPAStatus(id: string, status: RPAStatus, paymentDate?: Date) {
    const rpa = await prisma.rPA.update({
      where: { id },
      data: {
        status,
        ...(paymentDate ? { paymentDate } : {}),
      },
    });

    return rpa;
  }

  // ============================================
  // DESPESAS
  // ============================================

  async createExpense(data: any) {
    const expense = await prisma.expense.create({
      data,
    });

    return expense;
  }

  async getExpenses(professionalId: string, filters?: any) {
    const expenses = await prisma.expense.findMany({
      where: {
        professionalId,
        ...filters,
      },
      orderBy: { date: 'desc' },
    });

    return expenses;
  }

  async updateExpense(id: string, data: any) {
    const expense = await prisma.expense.update({
      where: { id },
      data,
    });

    return expense;
  }

  async deleteExpense(id: string) {
    await prisma.expense.delete({
      where: { id },
    });
  }

  // ============================================
  // CÁLCULO DE IMPOSTOS
  // ============================================

  async calculateTaxes(
    professionalId: string,
    referenceMonth: Date,
    taxRegime: TaxRegime
  ) {
    // Buscar receitas do mês
    const receipts = await prisma.receipt.findMany({
      where: {
        professionalId,
        issueDate: {
          gte: new Date(referenceMonth.getFullYear(), referenceMonth.getMonth(), 1),
          lt: new Date(referenceMonth.getFullYear(), referenceMonth.getMonth() + 1, 1),
        },
        status: { in: ['ISSUED', 'PAID'] },
      },
    });

    const rpas = await prisma.rPA.findMany({
      where: {
        professionalId,
        issueDate: {
          gte: new Date(referenceMonth.getFullYear(), referenceMonth.getMonth(), 1),
          lt: new Date(referenceMonth.getFullYear(), referenceMonth.getMonth() + 1, 1),
        },
        status: { in: ['ISSUED', 'PAID'] },
      },
    });

    // Buscar despesas dedutíveis
    const expenses = await prisma.expense.findMany({
      where: {
        professionalId,
        deductible: true,
        date: {
          gte: new Date(referenceMonth.getFullYear(), referenceMonth.getMonth(), 1),
          lt: new Date(referenceMonth.getFullYear(), referenceMonth.getMonth() + 1, 1),
        },
      },
    });

    const grossRevenue = receipts.reduce((sum, r) => sum + Number(r.amount), 0);
    const deductions = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const taxableIncome = grossRevenue - deductions;

    let inss = 0;
    let irpf = 0;
    let iss = 0;
    let dasSimples = 0;
    let details: any = {};

    switch (taxRegime) {
      case 'AUTONOMO_PF':
        inss = this.calculateINSS(grossRevenue);
        irpf = this.calculateIRRF(taxableIncome - inss);
        iss = taxableIncome * 0.05; // ISS varia por município, usando 5% como exemplo
        details = { inssRate: '11%-20%', irpfRate: 'Tabela progressiva', issRate: '5%' };
        break;

      case 'MEI':
        // MEI paga valor fixo mensal
        dasSimples = 67.00; // Valor de 2024 (atualizar anualmente)
        details = { type: 'MEI', value: 'Fixo mensal' };
        break;

      case 'SIMPLES_NACIONAL':
        // Anexo III ou V do Simples (exemplo: 15% para faixa inicial)
        dasSimples = grossRevenue * 0.15;
        details = { anexo: 'III', aliquota: '15%' };
        break;

      case 'LUCRO_PRESUMIDO':
        // Simplificado - deveria ter mais detalhes
        irpf = taxableIncome * 0.048; // 32% de presunção × 15% de IR
        iss = grossRevenue * 0.05;
        details = { presumptionRate: '32%', irRate: '15%' };
        break;

      default:
        break;
    }

    const totalTax = inss + irpf + iss + (dasSimples || 0);
    const netIncome = grossRevenue - totalTax - deductions;

    // Salvar cálculo
    const calculation = await prisma.taxCalculation.upsert({
      where: {
        professionalId_referenceMonth: {
          professionalId,
          referenceMonth,
        },
      },
      create: {
        professionalId,
        referenceMonth,
        taxRegime,
        grossRevenue,
        deductions,
        taxableIncome,
        inss,
        irpf,
        iss,
        dasSimples,
        totalTax,
        netIncome,
        details,
      },
      update: {
        taxRegime,
        grossRevenue,
        deductions,
        taxableIncome,
        inss,
        irpf,
        iss,
        dasSimples,
        totalTax,
        netIncome,
        details,
      },
    });

    return calculation;
  }

  async getTaxCalculations(professionalId: string, year?: number) {
    const where: any = { professionalId };

    if (year) {
      where.referenceMonth = {
        gte: new Date(year, 0, 1),
        lt: new Date(year + 1, 0, 1),
      };
    }

    const calculations = await prisma.taxCalculation.findMany({
      where,
      orderBy: { referenceMonth: 'desc' },
    });

    return calculations;
  }

  // ============================================
  // RELATÓRIOS PARA IR
  // ============================================

  async generateIRReport(professionalId: string, year: number) {
    const calculations = await this.getTaxCalculations(professionalId, year);
    const expenses = await prisma.expense.findMany({
      where: {
        professionalId,
        deductible: true,
        date: {
          gte: new Date(year, 0, 1),
          lt: new Date(year + 1, 0, 1),
        },
      },
    });

    const summary = {
      year,
      totalRevenue: calculations.reduce((sum, c) => sum + Number(c.grossRevenue), 0),
      totalDeductions: calculations.reduce((sum, c) => sum + Number(c.deductions), 0),
      totalINSS: calculations.reduce((sum, c) => sum + Number(c.inss), 0),
      totalIRPF: calculations.reduce((sum, c) => sum + Number(c.irpf), 0),
      totalISS: calculations.reduce((sum, c) => sum + Number(c.iss), 0),
      netIncome: calculations.reduce((sum, c) => sum + Number(c.netIncome), 0),
      expensesByCategory: this.groupExpensesByCategory(expenses),
      monthlyBreakdown: calculations,
    };

    return summary;
  }

  // ============================================
  // MÉTODOS AUXILIARES
  // ============================================

  private calculateINSS(amount: number): number {
    // Tabela 2024 - Autônomos
    const brackets = [
      { limit: 1302.00, rate: 0.075 },
      { limit: 2571.29, rate: 0.09 },
      { limit: 3856.94, rate: 0.12 },
      { limit: 7507.49, rate: 0.14 },
    ];

    let inss = 0;
    let previous = 0;

    for (const bracket of brackets) {
      if (amount > bracket.limit) {
        inss += (bracket.limit - previous) * bracket.rate;
        previous = bracket.limit;
      } else {
        inss += (amount - previous) * bracket.rate;
        break;
      }
    }

    return Math.min(inss, 7507.49 * 0.14); // Teto do INSS
  }

  private calculateIRRF(amount: number): number {
    // Tabela 2024
    const brackets = [
      { limit: 2112.00, rate: 0, deduction: 0 },
      { limit: 2826.65, rate: 0.075, deduction: 158.40 },
      { limit: 3751.05, rate: 0.15, deduction: 370.40 },
      { limit: 4664.68, rate: 0.225, deduction: 651.73 },
      { limit: Infinity, rate: 0.275, deduction: 884.96 },
    ];

    for (const bracket of brackets) {
      if (amount <= bracket.limit) {
        return Math.max(amount * bracket.rate - bracket.deduction, 0);
      }
    }

    return 0;
  }

  private groupExpensesByCategory(expenses: any[]) {
    const grouped: any = {};

    for (const expense of expenses) {
      const category = expense.category;
      if (!grouped[category]) {
        grouped[category] = {
          total: 0,
          count: 0,
          items: [],
        };
      }

      grouped[category].total += Number(expense.amount);
      grouped[category].count += 1;
      grouped[category].items.push(expense);
    }

    return grouped;
  }

  private async generateReceiptPDF(receipt: any): Promise<string> {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const receiptsDir = path.join(uploadDir, 'receipts');

    if (!fs.existsSync(receiptsDir)) {
      fs.mkdirSync(receiptsDir, { recursive: true });
    }

    const filename = `${receipt.receiptNumber}.pdf`;
    const filepath = path.join(receiptsDir, filename);

    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filepath);

    doc.pipe(stream);

    // Cabeçalho
    doc.fontSize(20).text('RECIBO DE PAGAMENTO', { align: 'center' });
    doc.moveDown();

    // Informações
    doc.fontSize(12);
    doc.text(`Recibo Nº: ${receipt.receiptNumber}`);
    doc.text(`Data: ${format(new Date(receipt.issueDate), 'dd/MM/yyyy')}`);
    doc.moveDown();

    doc.text(`Recebi de: ${receipt.patientName}`);
    doc.text(`CPF: ${receipt.patientCpf}`);
    doc.moveDown();

    doc.text(`Valor: R$ ${Number(receipt.amount).toFixed(2)}`);
    doc.text(`Referente a: ${receipt.description}`);
    doc.moveDown(2);

    // Rodapé
    doc.text(`${receipt.professional.user.name}`, { align: 'center' });
    doc.text(`${receipt.professional.councilType || ''} ${receipt.professional.councilNumber || ''}`, { align: 'center' });

    doc.end();

    return new Promise((resolve, reject) => {
      stream.on('finish', () => resolve(filepath));
      stream.on('error', reject);
    });
  }

  private async generateRPAPDF(rpa: any): Promise<string> {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const rpasDir = path.join(uploadDir, 'rpas');

    if (!fs.existsSync(rpasDir)) {
      fs.mkdirSync(rpasDir, { recursive: true });
    }

    const filename = `${rpa.rpaNumber}.pdf`;
    const filepath = path.join(rpasDir, filename);

    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filepath);

    doc.pipe(stream);

    // Cabeçalho
    doc.fontSize(20).text('RECIBO DE PAGAMENTO AUTÔNOMO - RPA', { align: 'center' });
    doc.moveDown();

    // Informações
    doc.fontSize(12);
    doc.text(`RPA Nº: ${rpa.rpaNumber}`);
    doc.text(`Data: ${format(new Date(rpa.issueDate), 'dd/MM/yyyy')}`);
    doc.moveDown();

    doc.text(`Tomador: ${rpa.companyName}`);
    doc.text(`CNPJ: ${rpa.companyCnpj}`);
    doc.moveDown();

    doc.text(`Prestador: ${rpa.professional.user.name}`);
    doc.text(`CPF: ${rpa.professional.user.cpf}`);
    doc.moveDown();

    doc.text(`Descrição: ${rpa.description}`);
    doc.moveDown();

    // Valores
    doc.text(`Valor Bruto: R$ ${Number(rpa.amount).toFixed(2)}`);
    doc.text(`(-) INSS: R$ ${Number(rpa.inss).toFixed(2)}`);
    doc.text(`(-) IRRF: R$ ${Number(rpa.irrf).toFixed(2)}`);
    doc.text(`Valor Líquido: R$ ${Number(rpa.netAmount).toFixed(2)}`, { bold: true });

    doc.end();

    return new Promise((resolve, reject) => {
      stream.on('finish', () => resolve(filepath));
      stream.on('error', reject);
    });
  }
}
