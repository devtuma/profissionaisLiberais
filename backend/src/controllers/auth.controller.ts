import { Response } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/auth.service';
import { AuthRequest } from '../middlewares/auth';
import { asyncHandler } from '../middlewares/errorHandler';

const authService = new AuthService();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(3),
  cpf: z.string().length(11),
  phone: z.string().optional(),
  role: z.enum(['ADMIN', 'PROFESSIONAL', 'SECRETARY', 'PATIENT']),
  professionalData: z
    .object({
      type: z.enum([
        'MEDICO',
        'PSICOLOGO',
        'DENTISTA',
        'FISIOTERAPEUTA',
        'NUTRICIONISTA',
        'ADVOGADO',
        'CONTADOR',
        'ARQUITETO',
        'ENGENHEIRO',
        'OUTRO',
      ]),
      specialty: z.string().optional(),
      councilType: z.string().optional(),
      councilNumber: z.string().optional(),
      councilState: z.string().optional(),
      taxRegime: z
        .enum([
          'MEI',
          'SIMPLES_NACIONAL',
          'LUCRO_PRESUMIDO',
          'LUCRO_REAL',
          'AUTONOMO_PF',
        ])
        .optional(),
    })
    .optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const register = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = registerSchema.parse(req.body);
  const result = await authService.register(data);

  res.status(201).json(result);
});

export const login = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { email, password } = loginSchema.parse(req.body);
  const result = await authService.login(email, password);

  res.json(result);
});

export const getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const profile = await authService.getProfile(userId);

  res.json(profile);
});
