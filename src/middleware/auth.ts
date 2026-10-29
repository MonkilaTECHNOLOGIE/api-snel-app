import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
declare global { namespace Express { interface Request { user?: { id: number; roles: Role[] } } } }
export interface AuthRequest extends Request { user?: { id: number; roles: Role[] } }
export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Authentification requise' });
  let payload: { id: number };
  try { payload = jwt.verify(token, process.env.JWT_SECRET!) as { id: number }; }
  catch { return res.status(401).json({ error: 'Jeton invalide ou expiré' }); }
  try {
    const user = await prisma.user.findUnique({ where: { id: payload.id }, select: { id: true, roles: { select: { role: true } }, status: true } });
    if (!user || user.status !== 'ACTIVE') return res.status(401).json({ error: 'Compte désactivé ou inexistant' });
    req.user = { id: user.id, roles: user.roles.map(({ role }) => role) }; next();
  } catch (error) { next(error); }
}
export function authorize(...roles: Role[]) { return (req: AuthRequest, res: Response, next: NextFunction) => { if (!req.user || (!req.user.roles.includes(Role.ADMIN) && !roles.some(role => req.user!.roles.includes(role)))) return res.status(403).json({ error: 'Accès interdit' }); next(); }; }
