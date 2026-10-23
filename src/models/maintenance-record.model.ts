import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  date: z.coerce.date(),
  type: z.string().min(1),
  technicien: z.string().min(1),
  statut: z.string().min(1),
  description: z.string().min(1),
  cabineId: z.number().int().positive(),
};
export const maintenancerecordModel = {
  name: 'maintenance',
  delegate: prisma.maintenanceRecord,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
