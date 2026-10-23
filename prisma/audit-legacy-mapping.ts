import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Row = Record<string, unknown>;
type LegacyData = Record<string, Row[]>;
const data = JSON.parse(readFileSync(resolve(process.cwd(), 'prisma/legacy-data.json'), 'utf8')) as LegacyData;
type Overrides = { cabinSubstationByLegacyId?: Record<string, number>; receiverSubscriberByLegacyId?: Record<string, number>; disturbanceCabinByLegacyId?: Record<string, number>; maintenanceCabinByLegacyId?: Record<string, number>; manoeuvreCodeAliases?: Record<string, string> };
const overrides = JSON.parse(readFileSync(resolve(process.cwd(), 'prisma/legacy-mapping-overrides.json'), 'utf8')) as Overrides;
const clean = (value: unknown) => String(value ?? '').trim();
const normalize = (value: unknown) => clean(value).toLowerCase().replace(/\s+/g, ' ');
const cabins = new Map((data.cabines ?? []).map(row => [Number(row.id_cabine), row]));
const subscribers = new Set((data.abonnes ?? []).map(row => Number(row.id)));
const receivers = new Map((data.recepteur ?? []).map(row => [Number(row.id), row]));
const manoeuvreCodes = new Set((data.mode_operatoire ?? []).map(row => clean(row.code)));

const unresolvedCabins = (data.cabines ?? [])
  .filter(row => !clean(row.poste_source) && overrides.cabinSubstationByLegacyId?.[String(row.id_cabine)] === undefined)
  .map(row => ({ legacyCabinId: Number(row.id_cabine), name: clean(row.denomination), commune: clean(row.commune), quartier: clean(row.quartier), feederId: Number(row.feeder), reason: 'poste_source absent; commune/quartier ne suffisent pas à identifier le poste' }));

const unresolvedCabinDisturbances = (data.perturbations ?? [])
  .flatMap(row => {
    const cabinId = Number(row.id_cabine);
    const cabin = cabins.get(cabinId);
    if (overrides.disturbanceCabinByLegacyId?.[String(row.id_pert)] !== undefined) return [];
    if (!cabin) return [{ legacyDisturbanceId: Number(row.id_pert), legacyCabinId: cabinId, reason: 'cabine référencée absente de la table cabines' }];
    if (!clean(cabin.poste_source) && overrides.cabinSubstationByLegacyId?.[String(cabinId)] === undefined) return [{ legacyDisturbanceId: Number(row.id_pert), legacyCabinId: cabinId, cabinName: clean(cabin.denomination), reason: 'cabine source sans poste_source' }];
    return [];
  });

const unresolvedReceiverLinks = (data.abonne_recepteur ?? [])
  .filter(row => (!subscribers.has(Number(row.id_abonne)) && overrides.receiverSubscriberByLegacyId?.[String(row.id_abonne)] === undefined) || !receivers.has(Number(row.id_recepteur)))
  .map(row => ({ legacySubscriberId: Number(row.id_abonne), legacyReceiverId: Number(row.id_recepteur), quantity: Number(row.Nbr_recepteur) || 1, reason: !subscribers.has(Number(row.id_abonne)) ? 'abonné référencé absent de la table abonnes' : 'récepteur référencé absent du catalogue' }));

const unresolvedMaintenance = (data.msibstalation ?? []).map(row => {
  const cabinName = normalize(row.tranche).replace(/^cabine\s+/, '');
  const stationName = normalize(row.sousstation);
  const candidates = (data.cabines ?? [])
    .filter(cabin => normalize(cabin.denomination).includes(cabinName) || cabinName.includes(normalize(cabin.denomination)))
    .map(cabin => ({ legacyCabinId: Number(cabin.id_cabine), name: clean(cabin.denomination), sourceStation: clean(cabin.poste_source), sameStation: normalize(cabin.poste_source) === stationName }));
  const exact = candidates.filter(candidate => candidate.sameStation && normalize(candidate.name) === cabinName);
  return exact.length === 1 || overrides.maintenanceCabinByLegacyId?.[String(row.id)] !== undefined ? null : { legacyMaintenanceId: Number(row.id), station: clean(row.sousstation), cabinLabel: clean(row.tranche), candidates, reason: 'aucune cabine unique dont le nom et le poste concordent' };
}).filter((row): row is NonNullable<typeof row> => row !== null);

const unmatchedCodes = (rows: Row[]) => [...new Set(rows.map(row => clean(row.code)).filter(code => !manoeuvreCodes.has(code) && !manoeuvreCodes.has(clean(overrides.manoeuvreCodeAliases?.[code]))) )].map(code => ({ sourceCode: code, rowCount: rows.filter(row => clean(row.code) === code).length }));
const archivedTables = [
  ['couter', 'table de comptage historique sans entité métier dans le modèle'],
  ['cvs', 'catalogue auxiliaire non référencé par les modèles actuels'],
  ['direction', 'annuaire organisationnel non demandé dans les interfaces métier'],
  ['dkx', 'catalogue de directions sans relation avec les entités importées'],
  ['feeder_cat', 'catalogue de niveaux/catégories sans relation étrangère exploitable'],
  ['feeder_trocons', 'tronçons de feeder sans modèle dédié dans le schéma actuel'],
  ['mode_operatoire_executed', 'exécutions sans en-tête de manœuvre correspondant ni modèle d’exécution'],
  ['msibstalation_caracteristique', 'caractéristiques de maintenance sans équipement/cabine lié avec certitude']
].map(([table, reason]) => ({ table, rowCount: (data[table] ?? []).length, reason }));
const review = {
  source: 'prisma/legacy-data.json',
  unresolved: {
    cabinsWithoutSubstation: unresolvedCabins,
    cabinDisturbances: unresolvedCabinDisturbances,
    receiverLinks: unresolvedReceiverLinks,
    maintenance: unresolvedMaintenance,
    manoeuvreStepsWithoutHeader: unmatchedCodes(data.mode_operatoire_detail ?? []),
    manoeuvreFeedersWithoutHeader: unmatchedCodes(data.mode_operatoire_feeder ?? []),
    manoeuvreExecutionsWithoutHeader: (data.mode_operatoire_executed ?? []).map(row => ({ legacyExecutionId: Number(row.id), sourceCode: clean(row.code), doneAt: clean(row.done_at), reason: 'code sans en-tête correspondant; données exécutant/date non représentées par le modèle courant' }))
  },
  archivedTablesWithoutDedicatedModel: archivedTables
};

const output = resolve(process.cwd(), 'prisma/legacy-mapping-review.json');
writeFileSync(output, `${JSON.stringify(review, null, 2)}\n`);
console.log(`Rapport de correspondance écrit: ${output}`);
console.log(JSON.stringify(Object.fromEntries(Object.entries(review.unresolved).map(([key, value]) => [key, value.length])), null, 2));
