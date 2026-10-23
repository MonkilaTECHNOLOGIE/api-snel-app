import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  name: z.string().min(1),
  code: z.string().min(1),
  commune: z.string().min(1),
  quartier: z.string().min(1),
  avenue: z.string().min(1),
  voltageGrid: z.string().min(1),
  totalCapacity: z.number().finite(),
  transformersCount: z.number().int().positive(),
  techType: z.string().min(1),
  telecomStatus: z.string().min(1),
  operator: z.string().min(1),
  transformerBrand: z.string().nullable().optional(),
  fireProtection: z.string().min(1),
  ventilation: z.string().min(1),
  commissioningDate: z.coerce.date(),
  status: z.enum(['En service','Maintenance','Hors service']).optional(),
};
export const substationModel = {
  name: 'substations',
  delegate: prisma.substation,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
