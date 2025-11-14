import prisma from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler';

export class InsuranceService {
  // ============================================
  // CONVÊNIOS
  // ============================================

  async createInsurance(data: {
    name: string;
    cnpj: string;
    phone?: string;
    email?: string;
  }) {
    const existing = await prisma.insurance.findUnique({
      where: { cnpj: data.cnpj },
    });

    if (existing) {
      throw new AppError('Insurance already exists', 400);
    }

    const insurance = await prisma.insurance.create({
      data,
    });

    return insurance;
  }

  async getInsurances(activeOnly: boolean = true) {
    const insurances = await prisma.insurance.findMany({
      where: activeOnly ? { active: true } : undefined,
      orderBy: { name: 'asc' },
    });

    return insurances;
  }

  async updateInsurance(id: string, data: any) {
    const insurance = await prisma.insurance.update({
      where: { id },
      data,
    });

    return insurance;
  }

  async deleteInsurance(id: string) {
    await prisma.insurance.update({
      where: { id },
      data: { active: false },
    });
  }

  // ============================================
  // CONTRATOS/TABELAS DE PROCEDIMENTOS
  // ============================================

  async createContract(data: {
    professionalId: string;
    insuranceId: string;
    procedureCode: string;
    procedureName: string;
    price: number;
  }) {
    const contract = await prisma.insuranceContract.create({
      data,
      include: {
        insurance: true,
      },
    });

    return contract;
  }

  async getContracts(professionalId: string, insuranceId?: string) {
    const contracts = await prisma.insuranceContract.findMany({
      where: {
        professionalId,
        ...(insuranceId ? { insuranceId } : {}),
        active: true,
      },
      include: {
        insurance: true,
      },
      orderBy: { procedureName: 'asc' },
    });

    return contracts;
  }

  async updateContract(id: string, data: any) {
    const contract = await prisma.insuranceContract.update({
      where: { id },
      data,
    });

    return contract;
  }

  async deleteContract(id: string) {
    await prisma.insuranceContract.update({
      where: { id },
      data: { active: false },
    });
  }

  // ============================================
  // RELATÓRIOS DE REEMBOLSO
  // ============================================

  async getReimbursementReport(
    professionalId: string,
    insuranceId?: string,
    startDate?: Date,
    endDate?: Date
  ) {
    const where: any = {
      professionalId,
      status: 'COMPLETED',
      ...(insuranceId ? { insuranceId } : {}),
    };

    if (startDate || endDate) {
      where.dateTime = {};
      if (startDate) where.dateTime.gte = startDate;
      if (endDate) where.dateTime.lte = endDate;
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        insurance: true,
        patient: { include: { user: true } },
      },
      orderBy: { dateTime: 'desc' },
    });

    // Agrupar por convênio
    const byInsurance: any = {};

    for (const apt of appointments) {
      if (!apt.insurance) continue;

      const insuranceName = apt.insurance.name;
      if (!byInsurance[insuranceName]) {
        byInsurance[insuranceName] = {
          insurance: apt.insurance,
          totalValue: 0,
          count: 0,
          appointments: [],
        };
      }

      byInsurance[insuranceName].totalValue += Number(apt.price || 0);
      byInsurance[insuranceName].count += 1;
      byInsurance[insuranceName].appointments.push(apt);
    }

    return {
      summary: Object.values(byInsurance),
      total: appointments.reduce((sum, apt) => sum + Number(apt.price || 0), 0),
      count: appointments.length,
    };
  }
}
