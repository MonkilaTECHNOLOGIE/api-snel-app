import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  fullName: z.string().min(1),
  avenue: z.string().min(1),
  ownerName: z.string().min(1),
  ownerPhone: z.string().nullable().optional(),
  occupantName: z.string().nullable().optional(),
  occupantPhone: z.string().nullable().optional(),
  apartmentsCount: z.number().int().positive(),
  inhabitantsCount: z.number().int().positive(),
  constructionType: z.string().min(1),
  email: z.string().email().nullable().optional(),
  policeNumber: z.string().min(1),
  longitude: z.number().finite().nullable().optional(),
  latitude: z.number().finite().nullable().optional(),
  managedConsumer: z.string().min(1),
  clientType: z.string().nullable().optional(),
  installedPower: z.number().finite().nullable().optional(),
  connectionType: z.string().min(1),
  compliance: z.string().min(1),
  meterType: z.string().min(1),
  meterNumber: z.string().nullable().optional(),
  substationId: z.number().int().positive(),
  cabinId: z.number().int().positive(),
};
export const abonneModel = {
  name: 'subscribers',
  delegate: prisma.abonne,
  createSchema: z.object(fields).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
