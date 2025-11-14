import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import prisma from '../utils/prisma';
import { logger } from '../utils/logger';

/**
 * Middleware para auditoria de ações (conformidade LGPD)
 */
export const auditLog = (action: string, entity: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const originalJson = res.json.bind(res);

    res.json = function (body: any) {
      // Log apenas se a operação foi bem-sucedida
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const entityId = body?.id || req.params.id || 'unknown';

        prisma.auditLog
          .create({
            data: {
              userId: req.user?.userId || 'anonymous',
              action,
              entity,
              entityId,
              changes: {
                body: req.body,
                params: req.params,
                query: req.query,
              },
              ipAddress: req.ip,
              userAgent: req.headers['user-agent'],
            },
          })
          .catch((err) => {
            logger.error('Error creating audit log:', err);
          });
      }

      return originalJson(body);
    };

    next();
  };
};
