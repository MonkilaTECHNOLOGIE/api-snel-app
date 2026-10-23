import test from 'node:test';
import assert from 'node:assert/strict';
import { substationModel } from '../src/models/substation.model';
import { feederModel } from '../src/models/feeder.model';
import { departModel } from '../src/models/depart.model';
import { abonneModel } from '../src/models/abonne.model';
import { equipementModel } from '../src/models/equipement.model';
import { manoeuvreModel } from '../src/models/manoeuvre.model';
import { incidentModel } from '../src/models/incident.model';
import { relevehoraireModel } from '../src/models/releve-horaire.model';

test('poste accepte les statuts fournis par le frontend et rejette un statut inconnu', () => {
  const base = { name:'Poste Centre', code:'PC-01', commune:'Gombe', quartier:'Centre', avenue:'Avenue 1', voltageGrid:'30/6.6 kV', totalCapacity:20, transformersCount:2, techType:'Intérieur', telecomStatus:'Actif', operator:'SNEL', fireProtection:'Extincteurs', ventilation:'Naturelle', commissioningDate:'2025-01-01' };
  assert.equal(substationModel.createSchema.parse({ ...base, status:'En service' }).status, 'En service');
  assert.throws(() => substationModel.createSchema.parse({ ...base, status:'Online' }));
});

test('feeder exige une capacité numérique et un poste lié', () => {
  const base = { name:'Départ Centre', voltageLevel:'6.6 kV', section:120, nominalIntensity:400, commissioningDate:'2025-01-01', substationId:1 };
  assert.equal(feederModel.createSchema.parse(base).substationId, 1);
  assert.throws(() => feederModel.createSchema.parse({ ...base, substationId:'1' }));
});

test('depart valide les libellés de statut SNEL', () => {
  const base = { code:'D-1', name:'Centre', cellNumber:'C1', targetZone:'Gombe', type:'Aérien', voltageLevel:'6.6kV', nominalCurrent:100, maxCapacity:250, currentLoad:60, installationType:'Souterrain', protectionType:'Disjoncteur', meteringState:'Actif', lastInspectionDate:'2025-01-01', feederId:1 };
  assert.equal(departModel.createSchema.parse({ ...base, status:'Sous tension' }).status, 'Sous tension');
  assert.throws(() => departModel.createSchema.parse({ ...base, status:'Running' }));
});

test('abonné utilise cabinId numérique et refuse cabineId', () => {
  const input = { fullName:'Aline Kabila', avenue:'Avenue 2', ownerName:'Aline Kabila', apartmentsCount:1, inhabitantsCount:3, constructionType:'Maçonnée', policeNumber:'SNEL-001', managedConsumer:'Résidentiel', connectionType:'Monophasé', compliance:'Conforme', meterType:'Prépayé', substationId:1, cabinId:2 };
  assert.equal(abonneModel.createSchema.parse(input).cabinId, 2);
  assert.throws(() => abonneModel.createSchema.parse({ ...input, cabinId:undefined, cabineId:2 }));
});

test('équipement conserve les noms exacts de l’interface et des nombres positifs', () => {
  const input = { nom:'Ampoule LED', puissanceWatts:10, quantite:4, subscriberId:1 };
  assert.deepEqual(equipementModel.createSchema.parse(input), input);
  assert.throws(() => equipementModel.createSchema.parse({ name:'Ampoule LED', powerWatts:10, quantity:4, subscriberId:1 }));
  assert.throws(() => equipementModel.createSchema.parse({ ...input, quantite:0 }));
});

test('manœuvre accepte les étapes et feeders imbriqués, et convertit la date', () => {
  const result = manoeuvreModel.createSchema.parse({ code:'MAN-01', statusColor:'orange', travailARealiser:'Entretien', etabliePar:'Chef', dateManoeuvre:'2025-01-01T08:00:00Z', substationId:1, steps:[{ position:'1', actionDesignation:'Ouvrir', obs:'Consignation' }], feeders:[{ feederName:'Centre', point:'Cellule 1', heure:'08:30' }] });
  assert.ok(result.dateManoeuvre instanceof Date);
  assert.equal(result.steps?.length, 1);
  assert.equal(result.feeders?.length, 1);
});

test('incident conserve date et heure d’apparition séparément', () => {
  const input = { dateApparition:'2025-01-01', heureApparition:'08:30', natureIncident:'Panne', affectedFeeder:'Centre', cause:'Défaut câble', substationId:1 };
  const result = incidentModel.createSchema.parse(input);
  assert.ok(result.dateApparition instanceof Date);
  assert.equal(result.heureApparition, '08:30');
});

test('valeurs de relevé sont un objet d’heures numériques', () => {
  const base = { dateReleve:'2025-01-01', operateur:'Agent', values:{'0':12.5,'1':15}, substationId:1, feederId:2 };
  assert.deepEqual(relevehoraireModel.createSchema.parse(base).values, base.values);
  assert.throws(() => relevehoraireModel.createSchema.parse({ ...base, values:{'0':'12.5'} }));
});
