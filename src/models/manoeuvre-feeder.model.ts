import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  feederName: z.string().min(1),
  point: z.string().min(1),
  heure: z.string().min(1),
  manoeuvreId: z.number().int().positive(),
};
export const manoeuvrefeederModel = {
  name: 'manoeuvreFeeders',
  delegate: prisma.manoeuvreFeeder,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
