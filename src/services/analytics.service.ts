import { prisma } from '../config/prisma';

/** Construit les statistiques de charge sans stocker de valeurs redondantes. */
export async function dashboard() {
  const [substations, feeders, cabins, subscribers, openIncidents, latestReadings] = await Promise.all([
    prisma.substation.count(), prisma.feeder.count(), prisma.cabine.count(), prisma.abonne.count(),
    prisma.incident.count({ where: { isRepairing: true } }),
    prisma.hourlyReleve.findMany({ orderBy: { dateReleve: 'desc' }, take: 500, include: { substation: true, feeder: true } }),
  ]);
  return { substations, feeders, cabins, subscribers, openIncidents, latestReadings };
}

export async function feederStats(feederId: number) {
  const feeder = await prisma.feeder.findUniqueOrThrow({ where: { id: feederId }, include: { substation: true, hourlyReadings: { orderBy: { dateReleve: 'desc' }, take: 100 } } });
  const samples = feeder.hourlyReadings.flatMap(row => Object.values(row.values as unknown as Record<string, unknown>).map(Number).filter(Number.isFinite));
  const values = (feeder.hourlyReadings[0]?.values ?? {}) as unknown as Record<string, number>;
  return { feederName: feeder.name, subStation: feeder.substation.name, capaciteNominale: feeder.nominalIntensity, chargeMoyenne: samples.length ? samples.reduce((a,b)=>a+b,0)/samples.length : 0, chargeMaximale: samples.length ? Math.max(...samples) : 0, values, dateReleve: feeder.hourlyReadings[0]?.dateReleve ?? null };
}

export async function cabinStats(cabinId: number) {
  const cabin = await prisma.cabine.findUniqueOrThrow({ where: { id: cabinId }, include: { maintenance: { orderBy: { date: 'desc' }, take: 100 }, readings: { orderBy: { dateReleve: 'desc' }, take: 100 } } });
  const nominal = Number.parseFloat(cabin.power.replace(',', '.')) || 0;
  const values: Record<string, number> = Object.assign({}, ...cabin.readings.map(row => row.values as unknown as Record<string, number>));
  const currents = Object.values(values).map(Number).filter(Number.isFinite);
  return { cabineName: cabin.name, commune: cabin.commune, typeCabine: cabin.type, puissanceKva: nominal, courantNominalA: cabin.caliberBT ?? 0, courantMaxReleveA: currents.length ? Math.max(...currents) : 0, values, historiqueMaintenance: cabin.maintenance };
}
