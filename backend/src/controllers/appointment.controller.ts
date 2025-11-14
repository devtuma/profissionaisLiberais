import { Response } from 'express';
import { z } from 'zod';
import { AppointmentService } from '../services/appointment.service';
import { AuthRequest } from '../middlewares/auth';
import { asyncHandler } from '../middlewares/errorHandler';

const appointmentService = new AppointmentService();

const createSchema = z.object({
  professionalId: z.string().uuid(),
  patientId: z.string().uuid(),
  dateTime: z.string().transform((val) => new Date(val)),
  duration: z.number().optional(),
  type: z.string().optional(),
  notes: z.string().optional(),
  price: z.number().optional(),
  insuranceId: z.string().uuid().optional(),
});

export const create = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = createSchema.parse(req.body);
  const appointment = await appointmentService.create(data);

  res.status(201).json(appointment);
});

export const findById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const appointment = await appointmentService.findById(id);

  res.json(appointment);
});

export const findByProfessional = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { professionalId } = req.params;
    const { date } = req.query;

    const appointments = await appointmentService.findByProfessional(
      professionalId,
      date as string
    );

    res.json(appointments);
  }
);

export const findByPatient = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { patientId } = req.params;
    const appointments = await appointmentService.findByPatient(patientId);

    res.json(appointments);
  }
);

export const update = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const data = req.body;

  const appointment = await appointmentService.update(id, data);

  res.json(appointment);
});

export const updateStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;

    const appointment = await appointmentService.updateStatus(id, status);

    res.json(appointment);
  }
);

export const remove = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  await appointmentService.delete(id);

  res.status(204).send();
});

export const getAvailableSlots = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { professionalId } = req.params;
    const { date, duration } = req.query;

    const slots = await appointmentService.getAvailableSlots(
      professionalId,
      date as string,
      duration ? parseInt(duration as string) : 60
    );

    res.json(slots);
  }
);
