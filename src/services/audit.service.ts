import { z } from 'zod';
import { prisma } from '../config/prisma';

const filters = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  action: z.string().optional(),
  entity: z.string().optional(),
  actorId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
  role: z.enum(['ADMIN', 'OPERATEUR', 'TECHNICIEN', 'LECTEUR']).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional()
});

export const auditService = {
  async list(query: unknown) {
    const { page, limit, action, entity, actorId, search, role, from, to } = filters.parse(query);
    const searchTerm = search?.trim();
    const endDate = to ? new Date(`${to}T00:00:00.000Z`) : undefined;
    if (endDate) endDate.setUTCDate(endDate.getUTCDate() + 1);
    const where = {
      ...(action ? { action } : {}),
      ...(entity ? { entity } : {}),
      ...(actorId ? { actorId } : {}),
      ...(role ? { actor: { roles: { some: { role } } } } : {}),
      ...((from || endDate) ? { createdAt: { ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}), ...(endDate ? { lt: endDate } : {}) } } : {}),
      ...(searchTerm ? { OR: [
        { action: { contains: searchTerm, mode: 'insensitive' as const } },
        { entity: { contains: searchTerm, mode: 'insensitive' as const } },
        { entityId: { contains: searchTerm, mode: 'insensitive' as const } },
        { method: { contains: searchTerm, mode: 'insensitive' as const } },
        { path: { contains: searchTerm, mode: 'insensitive' as const } },
        { actor: { fullName: { contains: searchTerm, mode: 'insensitive' as const } } },
        { actor: { email: { contains: searchTerm, mode: 'insensitive' as const } } }
      ] } : {})
    };
    const [data, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: { actor: { select: { id: true, fullName: true, email: true, roles: { select: { role: true } } } } }
      }),
      prisma.auditLog.count({ where })
    ]);
    return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }
};
