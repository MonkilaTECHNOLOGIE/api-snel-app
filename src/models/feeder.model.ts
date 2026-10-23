import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  name: z.string().min(1),
  voltageLevel: z.string().min(1),
  section: z.number().finite(),
  nominalIntensity: z.number().finite(),
  commissioningDate: z.coerce.date(),
  substationId: z.number().int().positive(),
};
export const feederModel = {
  name: 'feeders',
  delegate: prisma.feeder,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
