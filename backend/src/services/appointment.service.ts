import { AppointmentStatus } from '@prisma/client';
import prisma from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler';
import { startOfDay, endOfDay, parseISO } from 'date-fns';

interface CreateAppointmentData {
  professionalId: string;
  patientId: string;
  dateTime: Date;
  duration?: number;
  type?: string;
  notes?: string;
  price?: number;
  insuranceId?: string;
}

export class AppointmentService {
  async create(data: CreateAppointmentData) {
    // Verificar conflito de horário
    const conflict = await this.checkConflict(
      data.professionalId,
      data.dateTime,
      data.duration || 60
    );

    if (conflict) {
      throw new AppError('Time slot already booked', 400);
    }

    const appointment = await prisma.appointment.create({
      data: {
        ...data,
        status: 'SCHEDULED',
      },
      include: {
        professional: { include: { user: true } },
        patient: { include: { user: true } },
        insurance: true,
      },
    });

    return appointment;
  }

  async findById(id: string) {
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        professional: { include: { user: true } },
        patient: { include: { user: true } },
        insurance: true,
        medicalRecord: true,
      },
    });

    if (!appointment) {
      throw new AppError('Appointment not found', 404);
    }

    return appointment;
  }

  async findByProfessional(professionalId: string, date?: string) {
    const where: any = { professionalId };

    if (date) {
      const parsedDate = parseISO(date);
      where.dateTime = {
        gte: startOfDay(parsedDate),
        lte: endOfDay(parsedDate),
      };
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        patient: { include: { user: true } },
        insurance: true,
      },
      orderBy: { dateTime: 'asc' },
    });

    return appointments;
  }

  async findByPatient(patientId: string) {
    const appointments = await prisma.appointment.findMany({
      where: { patientId },
      include: {
        professional: { include: { user: true } },
        insurance: true,
      },
      orderBy: { dateTime: 'desc' },
    });

    return appointments;
  }

  async update(id: string, data: Partial<CreateAppointmentData>) {
    // Se está alterando data/hora, verificar conflito
    if (data.dateTime) {
      const appointment = await prisma.appointment.findUnique({
        where: { id },
      });

      if (!appointment) {
        throw new AppError('Appointment not found', 404);
      }

      const conflict = await this.checkConflict(
        appointment.professionalId,
        data.dateTime,
        data.duration || appointment.duration,
        id
      );

      if (conflict) {
        throw new AppError('Time slot already booked', 400);
      }
    }

    const appointment = await prisma.appointment.update({
      where: { id },
      data,
      include: {
        professional: { include: { user: true } },
        patient: { include: { user: true } },
        insurance: true,
      },
    });

    return appointment;
  }

  async updateStatus(id: string, status: AppointmentStatus) {
    const appointment = await prisma.appointment.update({
      where: { id },
      data: { status },
      include: {
        professional: { include: { user: true } },
        patient: { include: { user: true } },
      },
    });

    return appointment;
  }

  async delete(id: string) {
    await prisma.appointment.delete({
      where: { id },
    });
  }

  private async checkConflict(
    professionalId: string,
    dateTime: Date,
    duration: number,
    excludeId?: string
  ): Promise<boolean> {
    const endTime = new Date(dateTime.getTime() + duration * 60000);

    const conflicts = await prisma.appointment.findMany({
      where: {
        professionalId,
        id: excludeId ? { not: excludeId } : undefined,
        status: { notIn: ['CANCELLED', 'NO_SHOW'] },
        OR: [
          {
            AND: [
              { dateTime: { lte: dateTime } },
              {
                dateTime: {
                  gte: new Date(dateTime.getTime() - duration * 60000),
                },
              },
            ],
          },
          {
            AND: [
              { dateTime: { gte: dateTime } },
              { dateTime: { lt: endTime } },
            ],
          },
        ],
      },
    });

    return conflicts.length > 0;
  }

  async getAvailableSlots(
    professionalId: string,
    date: string,
    duration: number = 60
  ) {
    const parsedDate = parseISO(date);
    const appointments = await this.findByProfessional(professionalId, date);

    // Horário de trabalho padrão: 8h às 18h
    const workStart = 8;
    const workEnd = 18;
    const slots: { time: string; available: boolean }[] = [];

    for (let hour = workStart; hour < workEnd; hour++) {
      for (let minute = 0; minute < 60; minute += duration) {
        const slotTime = new Date(parsedDate);
        slotTime.setHours(hour, minute, 0, 0);

        const conflict = appointments.some((apt) => {
          const aptEnd = new Date(
            apt.dateTime.getTime() + apt.duration * 60000
          );
          const slotEnd = new Date(slotTime.getTime() + duration * 60000);

          return (
            (slotTime >= apt.dateTime && slotTime < aptEnd) ||
            (slotEnd > apt.dateTime && slotEnd <= aptEnd) ||
            (slotTime <= apt.dateTime && slotEnd >= aptEnd)
          );
        });

        slots.push({
          time: slotTime.toISOString(),
          available: !conflict,
        });
      }
    }

    return slots;
  }
}
