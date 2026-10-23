import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  dateReleve: z.coerce.date(),
  operateur: z.string().min(1),
  observation: z.string().nullable().optional(),
  values: z.record(z.string(),z.number()),
  substationId: z.number().int().positive(),
  feederId: z.number().int().positive(),
};
export const relevehoraireModel = {
  name: 'hourlyReadings',
  delegate: prisma.hourlyReleve,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
