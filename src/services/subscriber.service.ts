import { prisma } from '../config/prisma';
import { z } from 'zod';

const equipmentInput = z.object({ nom: z.string().min(1), puissanceWatts: z.number().nonnegative(), quantite: z.number().int().positive() });
const subscriberInput = z.object({
  substationId:z.number().int().positive(),cabinId:z.number().int().positive(),fullName:z.string().min(2),avenue:z.string().min(1),ownerName:z.string().min(1),
  ownerPhone:z.string().optional(),occupantName:z.string().optional(),occupantPhone:z.string().optional(),apartmentsCount:z.number().int().nonnegative(),
  inhabitantsCount:z.number().int().nonnegative(),constructionType:z.string().min(1),email:z.string().email().optional(),policeNumber:z.string().min(1),
  longitude:z.number().min(-180).max(180).optional(),latitude:z.number().min(-90).max(90).optional(),managedConsumer:z.string().min(1),
  clientType:z.string().optional(),installedPower:z.number().nonnegative().optional(),connectionType:z.string().min(1),compliance:z.string().min(1),
  meterType:z.string().min(1),meterNumber:z.string().optional(),equipements:z.array(equipmentInput).optional()
}).strict();

/** Garantit que l'abonné est affecté à une cabine appartenant à son poste. */
export async function createSubscriber(raw: unknown) {
  const input = subscriberInput.parse(raw);
  const { equipements = [], ...fields } = input;
  return prisma.$transaction(async tx => {
    const cabin = await tx.cabine.findUniqueOrThrow({ where: { id: input.cabinId }, select: { substationId: true } });
    if (cabin.substationId !== input.substationId) throw Object.assign(new Error('La cabine ne dépend pas du poste sélectionné'), { status: 400 });
    const installedPower = equipements.reduce((sum, item) => sum + item.puissanceWatts * item.quantite, 0) / 1000;
    return tx.abonne.create({ data: { ...fields, installedPower, equipements: { create: equipements } } as never, include: { equipements: true, receivers: true, cabine: true, substation: true } });
  });
}

export async function updateSubscriber(id: number, raw: unknown) {
  const input = subscriberInput.partial().parse(raw);
  const { equipements, ...fields } = input;
  delete fields.installedPower;
  return prisma.$transaction(async tx => {
    const current = await tx.abonne.findUniqueOrThrow({ where: { id }, include: { equipements: true } });
    const substationId = input.substationId ?? current.substationId;
    const cabinId = input.cabinId ?? current.cabinId;
    const cabin = await tx.cabine.findUniqueOrThrow({ where: { id: cabinId }, select: { substationId: true } });
    if (cabin.substationId !== substationId) throw Object.assign(new Error('La cabine ne dépend pas du poste sélectionné'), { status: 400 });
    if (!equipements) return tx.abonne.update({ where: { id }, data: fields as never, include: { equipements: true, receivers: true, cabine: true, substation: true } });
    await tx.equipement.deleteMany({ where: { subscriberId: id } });
    const installedPower = equipements.reduce((sum, item) => sum + item.puissanceWatts * item.quantite, 0) / 1000;
    return tx.abonne.update({ where: { id }, data: { ...fields, installedPower, equipements: { create: equipements } } as never, include: { equipements: true, receivers: true, cabine: true, substation: true } });
  });
}
