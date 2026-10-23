# Exemples de requêtes API SNEL

Toutes les routes métier suivantes nécessitent `Authorization: Bearer <token>`. Les dates doivent être envoyées en ISO 8601 et les identifiants de relation sont numériques.

## Créer un abonné et ses équipements

`POST /api/subscribers`

```json
{
  "fullName": "Jean Mukendi",
  "substationId": 1,
  "cabinId": 3,
  "avenue": "Avenue de la Paix",
  "ownerName": "Jean Mukendi",
  "ownerPhone": "+243810000000",
  "apartmentsCount": 1,
  "inhabitantsCount": 5,
  "constructionType": "Maçonnée",
  "policeNumber": "SNEL-001234",
  "managedConsumer": "Résidentiel",
  "connectionType": "Monophasé",
  "compliance": "Conforme",
  "meterType": "Prépayé",
  "equipements": [
    { "nom": "Réfrigérateur", "puissanceWatts": 250, "quantite": 1 },
    { "nom": "Ampoule LED", "puissanceWatts": 10, "quantite": 6 }
  ]
}
```

Le poste doit correspondre au poste de la cabine. `installedPower` est recalculé en kW et les équipements sont renvoyés sous `equipements`.

## Créer une manœuvre avec ses étapes et feeders

`POST /api/manoeuvres`

```json
{
  "code": "MAN-2026-001",
  "statusColor": "orange",
  "travailARealiser": "Maintenance préventive",
  "etabliePar": "Chef de quart",
  "dateManoeuvre": "2026-10-22T08:00:00.000Z",
  "substationId": 1,
  "steps": [
    { "position": "1", "actionDesignation": "Ouvrir le départ", "obs": "Consignation", "executed": false }
  ],
  "feeders": [
    { "feederName": "Départ Centre", "point": "Cellule 4", "heure": "08:30" }
  ]
}
```

Le compte authentifié est automatiquement enregistré comme auteur. Les feeders indiqués doivent exister sur le poste associé.

## Créer un relevé horaire

`POST /api/hourlyReadings`

```json
{
  "dateReleve": "2026-10-22T00:00:00.000Z",
  "operateur": "Opérateur de quart",
  "observation": "Fonctionnement normal",
  "values": { "0": 12.5, "1": 13.1, "2": 11.8 },
  "substationId": 1,
  "feederId": 2
}
```

Le poste doit être celui du feeder. L’utilisateur connecté est enregistré automatiquement comme opérateur ayant saisi le relevé.
