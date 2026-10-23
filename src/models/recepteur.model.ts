import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  name: z.string().min(1),
  power: z.number().finite(),
  hoursPerDay: z.number().finite(),
  consumptionPerDay: z.number().finite(),
  subscriberId: z.number().int().positive(),
};
export const recepteurModel = {
  name: 'receivers',
  delegate: prisma.recepteur,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
