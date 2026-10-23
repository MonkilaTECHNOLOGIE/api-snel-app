import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  dateApparition: z.coerce.date(),
  heureApparition: z.string().min(1),
  nature: z.string().min(1),
  cause: z.string().min(1),
  travauxEffectues: z.string().nullable().optional(),
  dateRemise: z.coerce.date().nullable().optional(),
  heureRemise: z.string().nullable().optional(),
  retablissement: z.string().min(1),
  departId: z.number().int().positive(),
};
export const perturbationdepartModel = {
  name: 'departDisturbances',
  delegate: prisma.perturbationDepart,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
