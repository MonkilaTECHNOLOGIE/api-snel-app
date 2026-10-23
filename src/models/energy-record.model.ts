import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  period: z.string().min(1),
  injectedEnergy: z.number().finite(),
  consumedEnergy: z.number().finite(),
  substationId: z.number().int().positive(),
  feederId: z.number().int().positive(),
};
export const energyrecordModel = {
  name: 'energyRecords',
  delegate: prisma.energyRecord,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
