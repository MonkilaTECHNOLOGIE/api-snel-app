import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const prisma = new PrismaClient();
type LegacyOverrides = {
  cabinSubstationByLegacyId?: Record<string, number>;
  receiverSubscriberByLegacyId?: Record<string, number>;
  disturbanceCabinByLegacyId?: Record<string, number>;
  maintenanceCabinByLegacyId?: Record<string, number>;
  manoeuvreCodeAliases?: Record<string, string>;
};
const text = (v: unknown, fallback = 'Non renseigné') => v == null || String(v).trim() === '' ? fallback : String(v).trim();
const num = (v: unknown, fallback = 0) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : fallback; };
const optionalNum = (v: unknown) => { if (v == null || String(v).trim() === '') return undefined; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : undefined; };
const date = (v: unknown) => {
  if (!v) return new Date('2000-01-01T00:00:00Z');
  const s = String(v);
  const legacyDate = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  const d = legacyDate ? new Date(`${legacyDate[3]!}-${legacyDate[2]!.padStart(2, '0')}-${legacyDate[1]!.padStart(2, '0')}T00:00:00Z`) : new Date(s);
  return Number.isNaN(d.getTime()) ? new Date('2000-01-01T00:00:00Z') : d;
};
const data = JSON.parse(readFileSync(resolve(process.cwd(), 'prisma/legacy-data.json'), 'utf8')) as Record<string, Array<Record<string, unknown>>>;
const overrides = JSON.parse(readFileSync(resolve(process.cwd(), 'prisma/legacy-mapping-overrides.json'), 'utf8')) as LegacyOverrides;
async function advanceSequence(table: string) {
  await prisma.$queryRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1), true)`);
}

async function importLegacy(adminId: number) {
  const assertIdOverrides = (name: string, entries: Record<string, number> | undefined, sourceIds: Set<string>) => {
    for (const [sourceId, targetId] of Object.entries(entries ?? {})) {
      if (!sourceIds.has(sourceId)) throw new Error(`Override ${name}: identifiant source ${sourceId} absent du dump`);
      if (!Number.isInteger(targetId) || targetId <= 0) throw new Error(`Override ${name}: la cible de ${sourceId} doit être un ID numérique positif`);
    }
  };
  assertIdOverrides('cabine → poste', overrides.cabinSubstationByLegacyId, new Set((data.cabines ?? []).map(r => String(r.id_cabine))));
  assertIdOverrides('abonné → récepteur', overrides.receiverSubscriberByLegacyId, new Set((data.abonne_recepteur ?? []).map(r => String(r.id_abonne))));
  assertIdOverrides('perturbation → cabine', overrides.disturbanceCabinByLegacyId, new Set((data.perturbations ?? []).map(r => String(r.id_pert))));
  assertIdOverrides('maintenance → cabine', overrides.maintenanceCabinByLegacyId, new Set((data.msibstalation ?? []).map(r => String(r.id))));
  const sourceChildCodes = new Set([...(data.mode_operatoire_detail ?? []), ...(data.mode_operatoire_feeder ?? [])].map(r => text(r.code)));
  const sourceHeaderCodes = new Set((data.mode_operatoire ?? []).map(r => text(r.code)));
  for (const [sourceCode, targetCode] of Object.entries(overrides.manoeuvreCodeAliases ?? {})) {
    if (!sourceChildCodes.has(sourceCode)) throw new Error(`Override code manœuvre: code source ${sourceCode} absent des détails et feeders`);
    if (!sourceHeaderCodes.has(targetCode)) throw new Error(`Override code manœuvre: l’en-tête cible ${targetCode} est absent du dump`);
  }
  const substations = new Map<number, number>();
  const feeders = new Map<number, number>();
  const lineFeeders = new Map<number, number>();
  const cabins = new Map<number, number>();
  const departures = new Map<number, number>();
  const subscriberCabin = new Map<number, number>();
  const importedSubscriberIds = new Map<number, number>();
  const subRows = data.sous_station ?? [];
  for (const r of subRows) {
    const id = Number(r.id_Sous_station);
    const row = { name: text(r.denomination_SS), code: `LEG-SS-${id}`, commune: 'Kinshasa', quartier: 'Non renseigné', avenue: 'Non renseigné', voltageGrid: 'Non renseigné', totalCapacity: 0, transformersCount: 0, techType: 'Legacy', telecomStatus: 'Non renseigné', operator: 'SNEL', fireProtection: 'Non renseigné', ventilation: 'Non renseigné', commissioningDate: new Date('2000-01-01T00:00:00Z'), status: Number(r.status) === 1 ? 'En service' : 'Hors service' };
    const saved = await prisma.substation.upsert({ where: { id }, update: row, create: { id, ...row } });
    substations.set(id, saved.id);
  }
  await advanceSequence('substations');
  const siteSubstations = new Map<string, number>();
  for (const row of subRows) siteSubstations.set(text(row.denomination_SS).toLowerCase(), substations.get(Number(row.id_Sous_station))!);
  const substationForSite = async (raw: unknown) => {
    const name = text(raw, '').trim(); const key = name.toLowerCase();
    if (!key) return undefined;
    const legacyId = Number(name);
    if (Number.isInteger(legacyId) && substations.has(legacyId)) return substations.get(legacyId);
    if (siteSubstations.has(key)) return siteSubstations.get(key)!;
    const parentCandidates = subRows.filter(s => {
      const parentName = text(s.denomination_SS).toLowerCase();
      return parentName.includes(key) || key.includes(parentName);
    });
    if (parentCandidates.length === 1) return substations.get(Number(parentCandidates[0]!.id_Sous_station));
    const slug = key.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase() || 'UNKNOWN';
    const code = `LEG-SITE-${slug}`;
    const row = { name, code, commune: 'Kinshasa', quartier: 'Non renseigné', avenue: 'Non renseigné', voltageGrid: 'Non renseigné', totalCapacity: 0, transformersCount: 0, techType: 'Legacy', telecomStatus: 'Non renseigné', operator: 'SNEL', fireProtection: 'Non renseigné', ventilation: 'Non renseigné', commissioningDate: new Date('2000-01-01T00:00:00Z'), status: 'En service' };
    const saved = await prisma.substation.upsert({ where: { code }, update: row, create: row });
    siteSubstations.set(key, saved.id); return saved.id;
  };

  let skippedFeeders = 0;
  for (const r of data.feeder ?? []) {
    const id = Number(r.id_Feeder); const sid = substations.get(Number(r.id_Sous_station));
    if (!sid) { skippedFeeders++; continue; }
    const row = { name: text(r.denomination_feeder), voltageLevel: 'Non renseigné', section: num(r.Section), nominalIntensity: num(r.SMVA), commissioningDate: date(r.date_ms), substationId: sid };
    const saved = await prisma.feeder.upsert({ where: { id }, update: row, create: { id, ...row } }); feeders.set(id, saved.id);
  }
  await advanceSequence('feeders');
  // The legacy dump stores 30 kV arrivals in a separate table; represent them as feeders too.
  for (const r of data['s/s_30kv'] ?? []) {
    const sid = substations.get(Number(r.id_Sous_station));
    if (!sid) { skippedFeeders++; continue; }
    const row = { name: text(r.denimmination), voltageLevel: '30 kV', section: num(r.section), nominalIntensity: num(r.IN), commissioningDate: new Date('2000-01-01T00:00:00Z'), substationId: sid };
    const existing = await prisma.feeder.findUnique({ where: { substationId_name: { substationId: sid, name: row.name } } });
    const saved = existing ?? await prisma.feeder.create({ data: row });
    lineFeeders.set(Number(r.id), saved.id);
  }
  const cabinSubstationIds = new Map<number, number>();
  let skippedCabins = 0;
  let overriddenCabins = 0;
  for (const r of data.cabines ?? []) {
    const sourceId = Number(r.id_cabine);
    // id=0 exists in the legacy dump but is not a valid generated primary key.
    const id = sourceId > 0 ? sourceId : 2_000_000 + Math.abs(sourceId);
    const source = text(r.poste_source, '');
    const explicitSubstationId = overrides.cabinSubstationByLegacyId?.[String(sourceId)];
    const sid = explicitSubstationId ?? await substationForSite(source);
    if (!sid) { skippedCabins++; continue; }
    if (explicitSubstationId !== undefined) {
      if (!await prisma.substation.findUnique({ where: { id: explicitSubstationId }, select: { id: true } })) throw new Error(`Override cabine ${sourceId}: substationId ${explicitSubstationId} inexistant`);
      overriddenCabins++;
    }
    const oldFeederId = Number(r.feeder);
    const oldFeeder = (data.feeder ?? []).find(f => Number(f.id_Feeder) === oldFeederId);
    let feederId = oldFeeder ? feeders.get(oldFeederId) : undefined;
    if (oldFeeder && substations.get(Number(oldFeeder.id_Sous_station)) !== sid) feederId = undefined;
    const row = { name: text(r.denomination, `Cabine ${id}`), commune: text(r.commune), quartier: text(r.quartier), avenue: text(r.avenue), power: text(r.puissance, '0'), voltageLevel: text(r.tension), type: text(r.type), regime: text(r.regime), aeration: text(r.aeration), pavement: text(r.pave), toiture: text(r.toit), protectionMT: text(r.protection_mt), protectionBT: text(r.protection_bt), brandBT: r.marque_bt ? text(r.marque_bt) : undefined, brandMT: r.marque_mt ? text(r.marque_mt) : undefined, caliberBT: optionalNum(r.calibre_bt), caliberMT: optionalNum(r.calibre_mt), tgbt: text(r.tgbt), inspectionDate: date(r.date_remise), publicFeeder: r.depart_public ? text(r.depart_public) : undefined, privateFeeder: r.depart_prive ? text(r.depart_prive) : undefined, outputCableState: text(r.cable), cabinState: text(r.etat_cabine), substationId: sid, feederId };
    const saved = await prisma.cabine.upsert({ where: { id }, update: row, create: { id, ...row } });
    // Keep relation maps keyed by the source identifier, even when it is 0.
    cabins.set(sourceId, saved.id); cabinSubstationIds.set(sourceId, sid);
  }
  let skippedDepartures = 0;
  for (const r of data.departs ?? []) {
    const id = Number(r.id); const oldCabin = Number(r.id_cabine);
    if (!cabins.has(oldCabin)) { skippedDepartures++; continue; }
    const cabinFeederId = Number((data.cabines ?? []).find(c => Number(c.id_cabine) === oldCabin)?.feeder);
    const fid = feeders.get(cabinFeederId);
    if (!fid) { skippedDepartures++; continue; }
    const cabinName = (data.cabines ?? []).find(c => Number(c.id_cabine) === oldCabin)?.denomination;
    const row = { code: `LEG-D-${id}`, name: text(r.num, `Départ ${id}`), cellNumber: text(r.num), targetZone: text(cabinName), type: 'Legacy', voltageLevel: 'Non renseigné', nominalCurrent: num(r.capacite_depart_nominal), maxCapacity: num(r.capacite_admise), currentLoad: num(r.capacite_atteinte), installationType: 'Non renseigné', lengthKm: r.longueur == null ? undefined : num(r.longueur), protectionType: 'Non renseigné', cableSection: r.section_cable ? text(r.section_cable) : undefined, meteringState: 'Non renseigné', lastInspectionDate: new Date('2000-01-01T00:00:00Z'), status: 'Sous tension', feederId: fid };
    const saved = await prisma.depart.upsert({ where: { id }, update: row, create: { id, ...row } }); departures.set(id, saved.id);
  }
  const avenueById = new Map((data.avenue ?? []).map(r => [Number(r.id), r]));
  const usedPoliceNumbers = new Set<string>();
  let skippedSubscribers = 0;
  for (const r of data.abonnes ?? []) {
    const id = Number(r.id); const avenueRec = avenueById.get(Number(r.id_Avenue));
    const oldDep = Number(avenueRec?.id_departs); const dep = (data.departs ?? []).find(x => Number(x.id) === oldDep);
    const cid = dep ? cabins.get(Number(dep.id_cabine)) : undefined;
    const sourceCabinId = dep ? Number(dep.id_cabine) : NaN;
    const sid = cabinSubstationIds.get(sourceCabinId);
    if (!cid || !sid) { skippedSubscribers++; continue; }
    const coord = text(r.longLat, '').split(/[;,\s]+/).map(Number);
    const sourcePolice = text(r.police_abonnement, `LEG-AB-${id}`);
    const policeNumber = usedPoliceNumbers.has(sourcePolice) ? `LEG-AB-${id}` : sourcePolice;
    usedPoliceNumbers.add(policeNumber);
    const longitude = coord[0]; const latitude = coord[1];
    const coordValid = longitude !== undefined && latitude !== undefined && Number.isFinite(longitude) && Number.isFinite(latitude) && Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90;
    const email = r.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(r.email)) ? text(r.email) : undefined;
    const row = { fullName: text(r.nom_abonnes), avenue: text(avenueRec?.designation), ownerName: text(r.nom_proprietaire), ownerPhone: r.telephones_proprietaire ? text(r.telephones_proprietaire) : undefined, occupantName: r.nom_occupant ? text(r.nom_occupant) : undefined, occupantPhone: r.telephones_occupant ? text(r.telephones_occupant) : undefined, apartmentsCount: Math.max(0, Math.round(num(r.nbr_apartement))), inhabitantsCount: Math.max(0, Math.round(num(r.nbr_habitant))), constructionType: text(r.type_construction), email, policeNumber, longitude: coordValid ? longitude : undefined, latitude: coordValid ? latitude : undefined, managedConsumer: text(r.consommateur_gere), clientType: text(r.type_client), installedPower: num(r.puissance_kw), connectionType: text(r.type_raccordement), compliance: text(r.conformite_installation), meterType: text(r.type_compteur), meterNumber: r.num_compteur ? text(r.num_compteur) : undefined, substationId: sid, cabinId: cid };
    const saved = await prisma.abonne.upsert({ where: { id }, update: row, create: { id, ...row } });
    subscriberCabin.set(id, cid);
    importedSubscriberIds.set(id, saved.id);
  }
  const receiverCatalog = new Map((data.recepteur ?? []).map(r => [Number(r.id), r]));
  const receiverLinks = new Map<string, { subscriberId: number; recepteurId: number; quantity: number }>();
  let skippedReceiverLinks = 0;
  for (const r of data.abonne_recepteur ?? []) {
    const legacySubscriberId = Number(r.id_abonne), recepteurId = Number(r.id_recepteur);
    const subscriberId = importedSubscriberIds.get(legacySubscriberId) ?? overrides.receiverSubscriberByLegacyId?.[String(legacySubscriberId)];
    // A stale source association is skipped instead of attaching it to the wrong subscriber.
    if (!subscriberId || !receiverCatalog.has(recepteurId)) { skippedReceiverLinks++; continue; }
    if (!subscriberCabin.has(legacySubscriberId) && !await prisma.abonne.findUnique({ where: { id: subscriberId }, select: { id: true } })) throw new Error(`Override association récepteur: abonné cible ${subscriberId} inexistant`);
    const key = `${subscriberId}:${recepteurId}`;
    const quantity = Math.max(1, Math.round(num(r.Nbr_recepteur, 1)));
    const prior = receiverLinks.get(key);
    receiverLinks.set(key, { subscriberId, recepteurId, quantity: Math.max(prior?.quantity ?? 0, quantity) });
  }
  let linkedReceivers = 0;
  for (const link of receiverLinks.values()) {
    const source = receiverCatalog.get(link.recepteurId)!;
    // The domain model stores one receiver per subscriber; expand the SQL join quantity into rows.
    for (let copy = 1; copy <= link.quantity; copy++) {
      const id = 1_000_000 + link.subscriberId * 100_000 + link.recepteurId * 100 + copy;
      const row = { name: text(source.appareil), power: num(source.puissance), hoursPerDay: num(source.heure_utilisation), consumptionPerDay: num(source.consommation), subscriberId: link.subscriberId };
      await prisma.recepteur.upsert({ where: { id }, update: row, create: { id, ...row } });
      linkedReceivers++;
    }
  }
  const manoeuvreIds = new Map<string, number>();
  const usedManoeuvreCodes = new Set<string>();
  for (const r of data.mode_operatoire ?? []) {
    const id = Number(r.id); const sourceCode = text(r.code, `LEG-MO-${id}`);
    const code = usedManoeuvreCodes.has(sourceCode) ? `LEG-MO-${id}-${sourceCode}` : sourceCode;
    usedManoeuvreCodes.add(sourceCode);
    const substationId = await substationForSite(r.sous_station);
    if (!substationId) continue;
    const row = { code, statusColor: text(r.statut, '1'), travailARealiser: text(r.travail), etabliePar: text(r.etabli_par), dateManoeuvre: date(r.date), status: text(r.statut, 'BROUILLON') === '1' ? 'VALIDEE' : 'BROUILLON', substationId, createdById: adminId };
    const saved = await prisma.manoeuvre.upsert({ where: { id }, update: row, create: { id, ...row } });
    if (!manoeuvreIds.has(sourceCode)) manoeuvreIds.set(sourceCode, saved.id);
  }
  const manoeuvreForCode = (code: string) => manoeuvreIds.get(code) ?? manoeuvreIds.get(overrides.manoeuvreCodeAliases?.[code] ?? '');
  const matchedStepRows = (data.mode_operatoire_detail ?? []).filter(r => manoeuvreForCode(text(r.code))).length;
  const matchedFeederRows = (data.mode_operatoire_feeder ?? []).filter(r => manoeuvreForCode(text(r.code))).length;
  for (const r of data.mode_operatoire_detail ?? []) {
    const manoeuvreId = manoeuvreForCode(text(r.code)); if (!manoeuvreId) continue;
    const id = Number(r.id); const row = { position: text(r.position), actionDesignation: text(r.action), obs: text(r.observation), executed: text(r.statut, '0') === '1', manoeuvreId };
    await prisma.manoeuvreStep.upsert({ where: { id }, update: row, create: { id, ...row } });
  }
  for (const r of data.mode_operatoire_feeder ?? []) {
    const manoeuvreId = manoeuvreForCode(text(r.code)); if (!manoeuvreId) continue;
    const id = Number(r.id); const row = { feederName: text(r.feeder), point: text(r.point), heure: text(r.heure), manoeuvreId };
    await prisma.manoeuvreFeeder.upsert({ where: { id }, update: row, create: { id, ...row } });
  }
  let skippedCabinDisturbances = 0;
  for (const r of data.perturbations ?? []) {
    const id = Number(r.id_pert); const legacyCabinId = Number(r.id_cabine);
    const cabineId = cabins.get(legacyCabinId) ?? overrides.disturbanceCabinByLegacyId?.[String(id)];
    if (!cabineId) { skippedCabinDisturbances++; continue; }
    if (!cabins.has(legacyCabinId) && !await prisma.cabine.findUnique({ where: { id: cabineId }, select: { id: true } })) throw new Error(`Override perturbation ${id}: cabine cible ${cabineId} inexistante`);
    const row = { dateApparition: date(r.date_apparution), heureApparition: '00:00', natureIncident: text(r.nature), cause: text(r.cause), organeAffecte: text(r.provenance), dateRemise: r.date_remiseApp ? date(r.date_remiseApp) : undefined, travauxEffectues: r.travaux ? text(r.travaux) : undefined, entite: text(r.organisme), retablissement: text(r.resultat), cabineId };
    await prisma.perturbationCabine.upsert({ where: { id }, update: row, create: { id, ...row } });
  }
  let skippedStationIncidents = 0;
  for (const r of data.perturbations_sous_station ?? []) {
    const id = Number(r.id_perturbations); const substationId = await substationForSite(r.station_concernee);
    if (!substationId) { skippedStationIncidents++; continue; }
    const feederName = text(r.etiquette, 'Non renseigné');
    const incidentNotes = [
      r.organe_affecte ? `Organe source: ${text(r.organe_affecte)}` : '',
      r.duree_indisp ? `Durée indisponibilité: ${text(r.duree_indisp)}` : '',
      r.C1 ? `C1: ${text(r.C1)}` : '', r.C2 ? `C2: ${text(r.C2)}` : '',
      r.visa_chef ? `Visa chef: ${text(r.visa_chef)}` : '',
      r.degre_criticite ? `Criticité: ${text(r.degre_criticite)}` : '',
      r.obs ? text(r.obs) : ''
    ].filter(Boolean).join(' — ');
    const row = { dateApparition: date(r.date), heureApparition: text(r.heure, '00:00'), natureIncident: text(r.nature_incident), affectedFeeder: feederName, chargeAvant: r.charge_avant ? text(r.charge_avant) : undefined, etiquette: r.etiquette ? text(r.etiquette) : undefined, cause: text(r.cause), emplacementDefaut: r.emplacement_defaut ? text(r.emplacement_defaut) : undefined, dateRemise: r.date_remise ? date(r.date_remise) : undefined, heureRemise: r.heure_remise ? text(r.heure_remise) : undefined, chargeApres: r.charge_apres ? text(r.charge_apres) : undefined, consequences: r.consequence ? text(r.consequence) : undefined, travauxEffectues: r.travaux ? text(r.travaux) : undefined, equipe: r.equipe ? text(r.equipe) : undefined, observation: incidentNotes || undefined, isRepairing: text(r.status, '').toLowerCase().includes('cours'), substationId, reportedById: adminId };
    await prisma.incident.upsert({ where: { id }, update: row, create: { id, ...row } });
  }
  for (const r of data.pertubation_depart ?? []) {
    const id = Number(r.id); const departId = departures.get(Number(r.id_depart)); if (!departId) continue;
    const row = { dateApparition: date(r.date_App), heureApparition: text(r.heur_App, '00:00'), nature: text(r.nature), cause: text(r.cause), travauxEffectues: r.travaux ? text(r.travaux) : undefined, dateRemise: r.date_rem ? date(r.date_rem) : undefined, heureRemise: r.heur_rem ? text(r.heur_rem) : undefined, retablissement: text(r.result), departId };
    await prisma.perturbationDepart.upsert({ where: { id }, update: row, create: { id, ...row } });
  }
  let skippedCableIncidents = 0;
  for (const r of data.panne_cable ?? []) {
    const id = 1_000_000 + Number(r.id);
    const substationId = await substationForSite(r.sousstation);
    if (!substationId) { skippedCableIncidents++; continue; }
    const feederRow = (data.feeder ?? []).find(f => text(f.denomination_feeder).toLowerCase() === text(r.feeder, '').toLowerCase() && substations.get(Number(f.id_Sous_station)) === substationId);
    const feederId = feederRow ? feeders.get(Number(feederRow.id_Feeder)) : undefined;
    const detail = [r.priorite ? `Priorité: ${text(r.priorite)}` : '', r.cab1 ? `Cabine 1: ${text(r.cab1)}` : '', r.cab2 ? `Cabine 2: ${text(r.cab2)}` : '', r.nbr_cab ? `Nombre de cabines: ${text(r.nbr_cab)}` : '', r.obs ? text(r.obs) : ''].filter(Boolean).join(' — ');
    const row = { dateApparition: date(r.date_app), heureApparition: '00:00', natureIncident: text(r.type), affectedFeeder: text(r.feeder), cause: text(r.obs || r.type), emplacementDefaut: text(r.trocon), consequences: r.secteurs ? text(r.secteurs) : undefined, dateRemise: r.date_remise ? date(r.date_remise) : undefined, observation: detail || undefined, isRepairing: Number(r.status) === 1, substationId, feederId, reportedById: adminId };
    await prisma.incident.upsert({ where: { id }, update: row, create: { id, ...row } });
  }
  let skippedMaintenance = 0;
  for (const r of data.msibstalation ?? []) {
    const cabin = (data.cabines ?? []).find(c => text(c.denomination).toLowerCase().trim() === text(r.tranche).toLowerCase().trim());
    const legacyCabinId = cabin ? Number(cabin.id_cabine) : undefined;
    const cabineId = (legacyCabinId === undefined ? undefined : cabins.get(legacyCabinId)) ?? overrides.maintenanceCabinByLegacyId?.[String(r.id)];
    if (!cabineId) { skippedMaintenance++; continue; }
    if ((legacyCabinId === undefined || !cabins.has(legacyCabinId)) && !await prisma.cabine.findUnique({ where: { id: cabineId }, select: { id: true } })) throw new Error(`Override maintenance ${r.id}: cabine cible ${cabineId} inexistante`);
    const id = Number(r.id); const row = { date: date(r.date_ms), type: text(r.equipement), technicien: text(r.entite), statut: 'Historique', description: [text(r.obs), `Sous-station: ${text(r.sousstation)}`, `Direction: ${text(r.direction)}`, `Niveau: ${text(r.niveauT)}`, `Heure: ${text(r.heure_ms)}`].join(' — '), cabineId, createdById: adminId };
    await prisma.maintenanceRecord.upsert({ where: { id }, update: row, create: { id, ...row } });
  }
  let skippedReadings = 0;
  let synthesizedReadingFeeders = 0;
  const feederBySiteAndName = new Map<string, number>();
  for (const feeder of await prisma.feeder.findMany({ select: { id: true, name: true, substationId: true } })) {
    const key = `${feeder.substationId}:${feeder.name.trim().toLowerCase().replace(/\s+/g, ' ')}`;
    feederBySiteAndName.set(key, feeder.id);
  }
  for (const r of data.releve ?? []) {
    const id = Number(r.id); const sourceSubstationId = Number(r.id_Sous_station); const substationId = substations.get(sourceSubstationId);
    if (!substationId) { skippedReadings++; continue; }
    const feederName = text(r.feeder, '').trim();
    if (!feederName) { skippedReadings++; continue; }
    const normalizeFeeder = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');
    const legacyFeeder = (data.feeder ?? []).find(f => normalizeFeeder(text(f.denomination_feeder, '')) === normalizeFeeder(feederName) && Number(f.id_Sous_station) === sourceSubstationId);
    const legacy30kv = (data['s/s_30kv'] ?? []).find(f => normalizeFeeder(text(f.denimmination, '')) === normalizeFeeder(feederName) && Number(f.id_Sous_station) === sourceSubstationId);
    let feederId = legacyFeeder ? feeders.get(Number(legacyFeeder.id_Feeder)) : legacy30kv ? lineFeeders.get(Number(legacy30kv.id)) : undefined;
    const feederKey = `${substationId}:${normalizeFeeder(feederName)}`;
    feederId ??= feederBySiteAndName.get(feederKey);
    if (!feederId) {
      // The reading itself identifies both the feeder label and its substation.
      // Preserve that relationship without inventing electrical characteristics.
      const saved = await prisma.feeder.create({ data: { name: feederName, voltageLevel: 'Non renseigné', section: 0, nominalIntensity: 0, commissioningDate: new Date('2000-01-01T00:00:00Z'), substationId } });
      feederId = saved.id; feederBySiteAndName.set(feederKey, feederId); synthesizedReadingFeeders++;
    }
    const hour = text(r.heur, 'inconnu'); const value = num(r.CA, num(r.IN));
    const readingNotes = [r.IN != null ? `IN source: ${text(r.IN)}` : '', r.TC != null ? `TC source: ${text(r.TC)}` : '', r.Obs ? text(r.Obs) : ''].filter(Boolean).join(' — ');
    const row = { dateReleve: date(r.date), operateur: 'Import SQL legacy', observation: readingNotes || undefined, values: { [hour]: value }, substationId, feederId, recordedById: adminId };
    await prisma.hourlyReleve.upsert({ where: { id }, update: row, create: { id, ...row } });
  }
  // Explicit legacy ids do not advance PostgreSQL's serial sequences by themselves.
  for (const table of ['substations', 'feeders', 'cabines', 'departs', 'abonnes', 'perturbations_cabine', 'incidents', 'perturbations_depart', 'hourly_releves']) {
    await advanceSequence(table);
  }
  for (const table of ['manoeuvres', 'manoeuvre_steps', 'manoeuvre_feeders', 'maintenance_records', 'recepteurs']) {
    await advanceSequence(table);
  }
  const savedFeederCount = await prisma.feeder.count();
  console.log(`Import SNEL effectué: ${siteSubstations.size} postes, ${savedFeederCount} feeders distincts, ${cabins.size} cabines (${overriddenCabins} poste(s) via correspondance manuelle), ${departures.size} départs, ${subscriberCabin.size} abonnés, ${linkedReceivers} lignes de récepteur; ${synthesizedReadingFeeders} feeders créés depuis les libellés explicites de relevés. Écartés faute de relation valide: ${skippedFeeders} feeders, ${skippedCabins} cabines, ${skippedDepartures} départs, ${skippedSubscribers} abonnés, ${skippedReceiverLinks} associations récepteur, ${skippedCabinDisturbances} perturbations de cabine, ${skippedStationIncidents} incidents poste, ${skippedCableIncidents} pannes câble, ${skippedMaintenance} maintenances, ${skippedReadings} relevés. Manœuvres rattachées: ${matchedStepRows}/${(data.mode_operatoire_detail ?? []).length} étapes, ${matchedFeederRows}/${(data.mode_operatoire_feeder ?? []).length} feeders.`);
}

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@snel.local';
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 12) throw new Error('Définir SEED_ADMIN_PASSWORD avec au moins 12 caractères pour créer le compte administrateur');
  const admin = await prisma.user.upsert({ where: { email }, update: {}, create: { fullName: 'Administrateur SNEL', email, passwordHash: await bcrypt.hash(password, 12), roles: { create: [{ role: Role.ADMIN }] } } });
  await importLegacy(admin.id);
  console.log(`Administrateur prêt: ${admin.email}`);
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
