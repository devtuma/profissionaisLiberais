import { Response } from 'express';
import { z } from 'zod';
import { MedicalRecordService } from '../services/medicalRecord.service';
import { AuthRequest } from '../middlewares/auth';
import { asyncHandler } from '../middlewares/errorHandler';

const medicalRecordService = new MedicalRecordService();

const createSchema = z.object({
  appointmentId: z.string().uuid(),
  professionalId: z.string().uuid(),
  patientId: z.string().uuid(),
  templateId: z.string().uuid().optional(),
  data: z.record(z.any()),
  diagnosis: z.string().optional(),
  prescription: z.string().optional(),
  observations: z.string().optional(),
  sensitiveFields: z.array(z.string()).optional(),
});

export const create = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = createSchema.parse(req.body);
  const record = await medicalRecordService.create(data);

  res.status(201).json(record);
});

export const findById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { decrypt } = req.query;

  const record = await medicalRecordService.findById(id, decrypt === 'true');

  res.json(record);
});

export const findByPatient = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { patientId } = req.params;
    const { decrypt } = req.query;

    const records = await medicalRecordService.findByPatient(
      patientId,
      decrypt === 'true'
    );

    res.json(records);
  }
);

export const update = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = req.body;

  const record = await medicalRecordService.update(id, data);

  res.json(record);
});

// Templates
export const createTemplate = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { professionalId } = req.params;
    const template = await medicalRecordService.createTemplate(
      professionalId,
      req.body
    );

    res.status(201).json(template);
  }
);

export const getTemplates = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { professionalId } = req.params;
    const { specialty } = req.query;

    const templates = await medicalRecordService.getTemplates(
      professionalId,
      specialty as string
    );

    res.json(templates);
  }
);

export const updateTemplate = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const template = await medicalRecordService.updateTemplate(id, req.body);

    res.json(template);
  }
);

export const deleteTemplate = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    await medicalRecordService.deleteTemplate(id);

    res.status(204).send();
  }
);
