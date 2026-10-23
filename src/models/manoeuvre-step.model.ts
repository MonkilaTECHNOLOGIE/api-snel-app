import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  position: z.string().min(1),
  actionDesignation: z.string().min(1),
  obs: z.string().min(1),
  executed: z.boolean().optional(),
  heureExecution: z.string().nullable().optional(),
  manoeuvreId: z.number().int().positive(),
};
export const manoeuvrestepModel = {
  name: 'manoeuvreSteps',
  delegate: prisma.manoeuvreStep,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
