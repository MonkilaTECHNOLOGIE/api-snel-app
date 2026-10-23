import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  dateApparition: z.coerce.date(),
  heureApparition: z.string().min(1),
  natureIncident: z.string().min(1),
  cause: z.string().min(1),
  organeAffecte: z.string().min(1),
  dateRemise: z.coerce.date().nullable().optional(),
  heureRemise: z.string().nullable().optional(),
  travauxEffectues: z.string().nullable().optional(),
  entite: z.string().min(1),
  retablissement: z.string().min(1),
  cabineId: z.number().int().positive(),
};
export const perturbationcabineModel = {
  name: 'cabinDisturbances',
  delegate: prisma.perturbationCabine,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
