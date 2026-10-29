import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
export function notFound(_req: Request, res: Response) { res.status(404).json({ error: 'Route introuvable' }); }
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) return res.status(400).json({ error: 'Données invalides', details: err.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message })) });
  if (err instanceof SyntaxError) return res.status(400).json({ error: 'JSON invalide' });
  if (err && typeof err === 'object' && 'status' in err && typeof err.status === 'number') {
    const message = 'message' in err && typeof err.message === 'string' ? err.message : 'Erreur de requête';
    return res.status(err.status).json({ error: message });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Une valeur unique existe déjà' });
    if (err.code === 'P2025') return res.status(404).json({ error: 'Ressource introuvable' });
    if (err.code === 'P2003') return res.status(400).json({ error: 'Relation invalide ou ressource liée inexistante' });
    if (err.code === 'P2011' || err.code === 'P2000') return res.status(400).json({ error: 'Un champ requis est manquant ou invalide' });
  }
  if (err instanceof Prisma.PrismaClientValidationError) return res.status(400).json({ error: 'Données incompatibles avec le modèle demandé' });
  if (err instanceof Prisma.PrismaClientInitializationError) {
    console.error('Connexion à la base de données impossible:', err.message);
    return res.status(503).json({ error: 'Base de données indisponible. Vérifiez la configuration DATABASE_URL et les identifiants PostgreSQL.' });
  }
  console.error(err); res.status(500).json({ error: 'Erreur interne du serveur' });
}
