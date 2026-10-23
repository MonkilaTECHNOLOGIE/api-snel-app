import { prisma } from '../config/prisma';
import { createSubscriber, updateSubscriber } from '../services/subscriber.service';

export type ResourceModel = { name: string; delegate: any; createSchema: any; updateSchema: any };
const dates = new Set(['commissioningDate','lastInspectionDate','inspectionDate','dateManoeuvre','dateApparition','dateRemise','dateReleve','date']);
function normalize(data: Record<string, unknown>) {
  for (const key of dates) if (typeof data[key] === 'string') {
    const value = new Date(data[key] as string);
    if (Number.isNaN(value.getTime())) throw Object.assign(new Error(`Date invalide: ${key}`), { status: 400 });
    data[key] = value;
  }
  for (const key of ['id','createdAt','updatedAt','createdById','reportedById','recordedById']) delete data[key];
  return data;
}
async function validate(model: ResourceModel, data: Record<string, unknown>) {
  if (model.name === 'substations' && data.status !== undefined && !['En service','Maintenance','Hors service'].includes(String(data.status))) throw Object.assign(new Error('Statut de poste invalide'), { status: 400 });
  if (model.name === 'departs' && data.status !== undefined && !['Sous tension','Hors tension','Délesté','Maintenance','En défaillance'].includes(String(data.status))) throw Object.assign(new Error('Statut de départ invalide'), { status: 400 });
  const feederId = Number(data.feederId), substationId = Number(data.substationId);
  if (feederId && substationId && ['cabins','hourlyReadings','energyRecords','incidents'].includes(model.name)) {
    const feeder = await prisma.feeder.findUniqueOrThrow({ where: { id: feederId }, select: { substationId: true } });
    if (feeder.substationId !== substationId) throw Object.assign(new Error('Le feeder ne dépend pas du poste sélectionné'), { status: 400 });
  }
}
export function createResourceService(model: ResourceModel) {
  const include = model.name === 'subscribers' ? { equipements: true, receivers: true, cabine: true, substation: true } : undefined;
  return {
    async list(query: { page?: unknown; limit?: unknown; where?: unknown }) {
      const page = Math.max(1, Number(query.page) || 1), limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
      let where: Record<string, unknown> = {};
      if (query.where !== undefined) { try { const parsed = JSON.parse(String(query.where)); if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(); where = parsed; } catch { throw Object.assign(new Error('Filtre where invalide'), { status: 400 }); } }
      const [data,total] = await Promise.all([model.delegate.findMany({ where, skip: (page-1)*limit, take: limit, orderBy: { id: 'desc' }, ...(include ? { include } : {}) }), model.delegate.count({ where })]);
      return { data, pagination: { page, limit, total, totalPages: Math.ceil(total/limit) } };
    },
    async get(id: number) { return model.delegate.findUniqueOrThrow({ where: { id }, ...(include ? { include } : {}) }); },
    async create(input: unknown, userId: number) {
      if (model.name === 'subscribers') return createSubscriber(input as never);
      const data = normalize(model.createSchema.parse(input)); await validate(model, data);
      if (model.name === 'manoeuvres' || model.name === 'maintenance') data.createdById = userId;
      if (model.name === 'incidents') data.reportedById = userId;
      if (model.name === 'hourlyReadings' || model.name === 'cabinReadings') data.recordedById = userId;
      return model.delegate.create({ data });
    },
    async update(id: number, input: unknown) {
      if (model.name === 'subscribers') return updateSubscriber(id, input as never);
      const data = normalize(model.updateSchema.parse(input));
      if (!Object.keys(data).length) throw Object.assign(new Error('Le corps ne peut pas être vide'), { status: 400 });
      const current = await model.delegate.findUniqueOrThrow({ where: { id } });
      await validate(model, { ...current, ...data });
      return model.delegate.update({ where: { id }, data });
    },
    async remove(id: number) { await model.delegate.delete({ where: { id } }); },
  };
}
export function parseId(raw: unknown) { if (typeof raw !== 'string') throw Object.assign(new Error('Identifiant invalide'), { status: 400 }); const id = Number(raw); if (!Number.isInteger(id) || id <= 0) throw Object.assign(new Error('Identifiant invalide'), { status: 400 }); return id; }
