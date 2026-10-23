import { z } from 'zod';
import { prisma } from '../config/prisma';
const fields = {
  code: z.string().min(1),
  statusColor: z.string().min(1),
  travailARealiser: z.string().min(1),
  etabliePar: z.string().min(1),
  dateManoeuvre: z.coerce.date(),
  status: z.string().optional(),
  substationId: z.number().int().positive(),
};
const step = z.object({
  position: z.string().min(1), actionDesignation: z.string().min(1), obs: z.string(),
  executed: z.boolean().optional(), heureExecution: z.string().nullable().optional(),
});
const feeder = z.object({ feederName: z.string().min(1), point: z.string().min(1), heure: z.string().min(1) });
export const manoeuvreModel = {
  name: 'manoeuvres',
  delegate: prisma.manoeuvre,
  createSchema: z.object({ ...fields, steps: z.array(step).optional(), feeders: z.array(feeder).optional() }).strict(),
  updateSchema: z.object(fields).partial().strict(),
};
