import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  nom: z.string().min(1),
  puissanceWatts: z.number().finite(),
  quantite: z.number().int().positive(),
  subscriberId: z.number().int().positive(),
};
export const equipementModel = {
  name: 'equipment',
  delegate: prisma.equipement,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
