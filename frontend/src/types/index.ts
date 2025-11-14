export interface User {
  id: string;
  email: string;
  name: string;
  cpf: string;
  phone?: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export enum UserRole {
  ADMIN = 'ADMIN',
  PROFESSIONAL = 'PROFESSIONAL',
  SECRETARY = 'SECRETARY',
  PATIENT = 'PATIENT',
}

export enum ProfessionalType {
  MEDICO = 'MEDICO',
  PSICOLOGO = 'PSICOLOGO',
  DENTISTA = 'DENTISTA',
  FISIOTERAPEUTA = 'FISIOTERAPEUTA',
  NUTRICIONISTA = 'NUTRICIONISTA',
  ADVOGADO = 'ADVOGADO',
  CONTADOR = 'CONTADOR',
  ARQUITETO = 'ARQUITETO',
  ENGENHEIRO = 'ENGENHEIRO',
  OUTRO = 'OUTRO',
}

export enum TaxRegime {
  MEI = 'MEI',
  SIMPLES_NACIONAL = 'SIMPLES_NACIONAL',
  LUCRO_PRESUMIDO = 'LUCRO_PRESUMIDO',
  LUCRO_REAL = 'LUCRO_REAL',
  AUTONOMO_PF = 'AUTONOMO_PF',
}

export enum AppointmentStatus {
  SCHEDULED = 'SCHEDULED',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
}

export interface Appointment {
  id: string;
  professionalId: string;
  patientId: string;
  dateTime: string;
  duration: number;
  status: AppointmentStatus;
  type?: string;
  notes?: string;
  price?: number;
  insuranceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MedicalRecord {
  id: string;
  appointmentId: string;
  professionalId: string;
  patientId: string;
  templateId?: string;
  data: Record<string, any>;
  diagnosis?: string;
  prescription?: string;
  observations?: string;
  createdAt: string;
  updatedAt: string;
}
