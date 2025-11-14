import prisma from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler';
import { encryption } from '../utils/encryption';

interface CreateMedicalRecordData {
  appointmentId: string;
  professionalId: string;
  patientId: string;
  templateId?: string;
  data: Record<string, any>;
  diagnosis?: string;
  prescription?: string;
  observations?: string;
  sensitiveFields?: string[]; // Campos que devem ser criptografados
}

export class MedicalRecordService {
  async create(data: CreateMedicalRecordData) {
    // Verificar se já existe prontuário para esta consulta
    const existing = await prisma.medicalRecord.findUnique({
      where: { appointmentId: data.appointmentId },
    });

    if (existing) {
      throw new AppError('Medical record already exists for this appointment', 400);
    }

    // Criptografar campos sensíveis
    const encryptedData = this.encryptSensitiveData(
      data.data,
      data.sensitiveFields || []
    );

    const medicalRecord = await prisma.medicalRecord.create({
      data: {
        appointmentId: data.appointmentId,
        professionalId: data.professionalId,
        patientId: data.patientId,
        templateId: data.templateId,
        data: encryptedData.data,
        diagnosis: data.diagnosis,
        prescription: data.prescription,
        observations: data.observations,
        encryptedFields: data.sensitiveFields || [],
      },
      include: {
        professional: { include: { user: true } },
        patient: { include: { user: true } },
        template: true,
        appointment: true,
      },
    });

    return medicalRecord;
  }

  async findById(id: string, decrypt: boolean = false) {
    const record = await prisma.medicalRecord.findUnique({
      where: { id },
      include: {
        professional: { include: { user: true } },
        patient: { include: { user: true } },
        template: true,
        appointment: true,
      },
    });

    if (!record) {
      throw new AppError('Medical record not found', 404);
    }

    if (decrypt && record.encryptedFields) {
      record.data = this.decryptSensitiveData(
        record.data as Record<string, any>,
        record.encryptedFields as string[]
      );
    }

    return record;
  }

  async findByPatient(patientId: string, decrypt: boolean = false) {
    const records = await prisma.medicalRecord.findMany({
      where: { patientId },
      include: {
        professional: { include: { user: true } },
        template: true,
        appointment: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (decrypt) {
      return records.map((record) => ({
        ...record,
        data: this.decryptSensitiveData(
          record.data as Record<string, any>,
          (record.encryptedFields as string[]) || []
        ),
      }));
    }

    return records;
  }

  async update(id: string, data: Partial<CreateMedicalRecordData>) {
    const existing = await this.findById(id);

    let updatedData = data.data;
    if (data.data && data.sensitiveFields) {
      const encrypted = this.encryptSensitiveData(data.data, data.sensitiveFields);
      updatedData = encrypted.data;
    }

    const record = await prisma.medicalRecord.update({
      where: { id },
      data: {
        ...data,
        data: updatedData,
        encryptedFields: data.sensitiveFields,
      },
      include: {
        professional: { include: { user: true } },
        patient: { include: { user: true } },
        template: true,
      },
    });

    return record;
  }

  // Templates
  async createTemplate(professionalId: string, templateData: any) {
    const template = await prisma.medicalRecordTemplate.create({
      data: {
        professionalId,
        name: templateData.name,
        specialty: templateData.specialty,
        fields: templateData.fields,
      },
    });

    return template;
  }

  async getTemplates(professionalId: string, specialty?: string) {
    const templates = await prisma.medicalRecordTemplate.findMany({
      where: {
        professionalId,
        active: true,
        ...(specialty ? { specialty } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return templates;
  }

  async updateTemplate(id: string, data: any) {
    const template = await prisma.medicalRecordTemplate.update({
      where: { id },
      data,
    });

    return template;
  }

  async deleteTemplate(id: string) {
    await prisma.medicalRecordTemplate.update({
      where: { id },
      data: { active: false },
    });
  }

  // Métodos privados para criptografia
  private encryptSensitiveData(
    data: Record<string, any>,
    sensitiveFields: string[]
  ): { data: Record<string, any> } {
    const result = { ...data };

    for (const field of sensitiveFields) {
      if (result[field]) {
        result[field] = encryption.encrypt(JSON.stringify(result[field]));
      }
    }

    return { data: result };
  }

  private decryptSensitiveData(
    data: Record<string, any>,
    encryptedFields: string[]
  ): Record<string, any> {
    const result = { ...data };

    for (const field of encryptedFields) {
      if (result[field]) {
        try {
          result[field] = JSON.parse(encryption.decrypt(result[field]));
        } catch (error) {
          // Se falhar a descriptografia, manter o valor original
          console.error(`Failed to decrypt field ${field}:`, error);
        }
      }
    }

    return result;
  }
}
