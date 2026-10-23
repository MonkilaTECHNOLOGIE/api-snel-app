import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  dateReleve: z.coerce.date(),
  operateur: z.string().min(1),
  observation: z.string().nullable().optional(),
  values: z.record(z.string(),z.number()),
  cabineId: z.number().int().positive(),
};
export const relevecabineModel = {
  name: 'cabinReadings',
  delegate: prisma.cabineReleve,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
