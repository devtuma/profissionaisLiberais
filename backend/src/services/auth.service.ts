import bcrypt from 'bcryptjs';
import { UserRole, ProfessionalType, TaxRegime } from '@prisma/client';
import prisma from '../utils/prisma';
import { generateToken } from '../utils/jwt';
import { AppError } from '../middlewares/errorHandler';

interface RegisterData {
  email: string;
  password: string;
  name: string;
  cpf: string;
  phone?: string;
  role: UserRole;
  professionalData?: {
    type: ProfessionalType;
    specialty?: string;
    councilType?: string;
    councilNumber?: string;
    councilState?: string;
    taxRegime?: TaxRegime;
  };
}

export class AuthService {
  async register(data: RegisterData) {
    // Verificar se usuário já existe
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: data.email }, { cpf: data.cpf }],
      },
    });

    if (existingUser) {
      throw new AppError('User already exists', 400);
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(data.password, 10);

    // Criar usuário
    const user = await prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        name: data.name,
        cpf: data.cpf,
        phone: data.phone,
        role: data.role,
        ...(data.role === 'PROFESSIONAL' && data.professionalData
          ? {
              professional: {
                create: data.professionalData,
              },
            }
          : {}),
        ...(data.role === 'PATIENT'
          ? {
              patient: {
                create: {},
              },
            }
          : {}),
        ...(data.role === 'SECRETARY'
          ? {
              secretary: {
                create: {},
              },
            }
          : {}),
      },
      include: {
        professional: true,
        patient: true,
        secretary: true,
      },
    });

    // Gerar token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    // Remover senha do retorno
    const { password, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  async login(email: string, password: string) {
    // Buscar usuário
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        professional: true,
        patient: true,
        secretary: true,
      },
    });

    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }

    if (!user.active) {
      throw new AppError('User is inactive', 401);
    }

    // Verificar senha
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new AppError('Invalid credentials', 401);
    }

    // Gerar token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    // Remover senha do retorno
    const { password: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        professional: true,
        patient: true,
        secretary: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}
