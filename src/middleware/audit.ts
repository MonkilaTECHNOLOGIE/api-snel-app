import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';

const MUTATIONS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Journalise les opérations réussies sans enregistrer le corps (mots de passe ou données personnelles). */
export function auditMutations(req: Request, res: Response, next: NextFunction) {
  res.once('finish', () => {
    const actorId = req.user?.id;
    if (!actorId || !MUTATIONS.has(req.method) || res.statusCode < 200 || res.statusCode >= 300) return;

    const segments = req.path.split('/').filter(Boolean);
    const area = segments[1] || 'api';
    let action = ({ POST: 'CREATE', PUT: 'UPDATE', PATCH: 'UPDATE', DELETE: 'DELETE' } as Record<string, string>)[req.method] || 'UPDATE';
    if (area === 'auth' && segments[2] === 'register') action = 'USER_CREATE';
    if (area === 'auth' && segments[2] === 'me') action = 'PROFILE_UPDATE';
    if (area === 'auth' && segments[2] === 'change-password') action = 'PASSWORD_CHANGE';

    void prisma.auditLog.create({
      data: {
        actorId,
        action,
        entity: area,
        entityId: segments[2] && /^\d+$/.test(segments[2]) ? segments[2] : null,
        method: req.method,
        path: req.originalUrl.split('?')[0] || req.path,
        statusCode: res.statusCode
      }
    }).catch(error => console.error('Échec de journalisation d’audit:', error instanceof Error ? error.message : 'erreur inconnue'));
  });
  next();
}
