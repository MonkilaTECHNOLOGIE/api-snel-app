import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { equipementModel } from '../../models/equipement.model';
import { createResourceService } from '../../core/resource.service';

const base = createResourceService(equipementModel);
async function recalculateInstalledPower(tx: Prisma.TransactionClient, subscriberId: number) {
  const equipment = await tx.equipement.findMany({ where: { subscriberId }, select: { puissanceWatts: true, quantite: true } });
  const installedPower = equipment.reduce((total, item) => total + item.puissanceWatts * item.quantite, 0) / 1000;
  await tx.abonne.update({ where: { id: subscriberId }, data: { installedPower } });
}

export const equipementService = {
  ...base,
  async create(input: unknown) {
    const data = equipementModel.createSchema.parse(input);
    return prisma.$transaction(async tx => {
      const created = await tx.equipement.create({ data });
      await recalculateInstalledPower(tx, created.subscriberId);
      return created;
    });
  },
  async update(id: number, input: unknown) {
    const data = equipementModel.updateSchema.parse(input);
    if (!Object.keys(data).length) throw Object.assign(new Error('Le corps ne peut pas être vide'), { status: 400 });
    return prisma.$transaction(async tx => {
      const previous = await tx.equipement.findUniqueOrThrow({ where: { id } });
      const updated = await tx.equipement.update({ where: { id }, data });
      await recalculateInstalledPower(tx, previous.subscriberId);
      if (updated.subscriberId !== previous.subscriberId) await recalculateInstalledPower(tx, updated.subscriberId);
      return updated;
    });
  },
  async remove(id: number) {
    return prisma.$transaction(async tx => {
      const previous = await tx.equipement.findUniqueOrThrow({ where: { id } });
      await tx.equipement.delete({ where: { id } });
      await recalculateInstalledPower(tx, previous.subscriberId);
    });
  },
};
