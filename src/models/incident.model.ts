import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  dateApparition: z.coerce.date(),
  heureApparition: z.string().min(1),
  natureIncident: z.string().min(1),
  affectedFeeder: z.string().min(1),
  chargeAvant: z.string().nullable().optional(),
  etiquette: z.string().nullable().optional(),
  cause: z.string().min(1),
  emplacementDefaut: z.string().nullable().optional(),
  dateRemise: z.coerce.date().nullable().optional(),
  heureRemise: z.string().nullable().optional(),
  chargeApres: z.string().nullable().optional(),
  consequences: z.string().nullable().optional(),
  travauxEffectues: z.string().nullable().optional(),
  equipe: z.string().nullable().optional(),
  observation: z.string().nullable().optional(),
  isRepairing: z.boolean().optional(),
  substationId: z.number().int().positive(),
  feederId: z.number().int().positive().nullable().optional(),
};
export const incidentModel = {
  name: 'incidents',
  delegate: prisma.incident,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
