import { prisma } from '../../config/prisma';
import { createResourceService } from '../../core/resource.service';
import { manoeuvreModel } from '../../models/manoeuvre.model';

const base = createResourceService(manoeuvreModel);
export const manoeuvreService = {
  ...base,
  async create(input: unknown, userId: number) {
    const { steps = [], feeders = [], ...data } = manoeuvreModel.createSchema.parse(input);
    const feederNames = [...new Set(feeders.map(feeder => feeder.feederName))];
    if (feederNames.length) {
      const existing = await prisma.feeder.findMany({ where: { substationId: data.substationId, name: { in: feederNames } }, select: { name: true } });
      const found = new Set(existing.map(feeder => feeder.name));
      const missing = feederNames.filter(name => !found.has(name));
      if (missing.length) throw Object.assign(new Error(`Feeder(s) absent(s) du poste: ${missing.join(', ')}`), { status: 400 });
    }
    return prisma.manoeuvre.create({
      data: {
        ...data,
        createdById: userId,
        steps: { create: steps },
        feeders: { create: feeders },
      },
      include: { substation: true, steps: true, feeders: true },
    });
  },
};
