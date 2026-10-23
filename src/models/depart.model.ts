import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  code: z.string().min(1),
  name: z.string().min(1),
  cellNumber: z.string().min(1),
  targetZone: z.string().min(1),
  type: z.string().min(1),
  voltageLevel: z.string().min(1),
  nominalCurrent: z.number().finite(),
  maxCapacity: z.number().finite(),
  currentLoad: z.number().finite(),
  installationType: z.string().min(1),
  lengthKm: z.number().finite().nullable().optional(),
  protectionType: z.string().min(1),
  cableSection: z.string().nullable().optional(),
  meteringState: z.string().min(1),
  lastInspectionDate: z.coerce.date(),
  status: z.enum(['Sous tension','Hors tension','Délesté','Maintenance','En défaillance']).optional(),
  feederId: z.number().int().positive(),
};
export const departModel = {
  name: 'departs',
  delegate: prisma.depart,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
