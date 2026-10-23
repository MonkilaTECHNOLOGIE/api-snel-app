# API de gestion SNEL

Backend REST en Node.js/TypeScript pour la gestion des abonnés, postes, feeders, départs, cabines, manœuvres, perturbations, relevés et maintenances.

**Author: Jonathan Monkila**

## Démarrage

1. Installer Node.js 20+ et PostgreSQL.
2. Copier `.env.example` vers `.env`, puis renseigner `DATABASE_URL` et une valeur aléatoire d’au moins 32 caractères pour `JWT_SECRET`.
3. Installer les dépendances avec `npm install`.
4. Générer le client et appliquer le schéma: `npm run prisma:generate` puis `npm run prisma:migrate` (en développement; en déploiement utiliser `npm run prisma:migrate:deploy`).
5. Définir `SEED_ADMIN_PASSWORD` (et éventuellement `SEED_ADMIN_EMAIL`), puis lancer `npm run prisma:seed` pour créer le premier administrateur.
6. Démarrer avec `npm run dev` ou construire puis lancer avec `npm run build && npm start`.

`GET /api/health` vérifie que le serveur répond; `GET /api/health/ready` vérifie aussi la connexion PostgreSQL et renvoie HTTP 503 si la base est indisponible.

## Authentification

`POST /api/auth/login` accepte `{ "email": "...", "password": "..." }` et renvoie un JWT. Pour les routes privées, envoyer `Authorization: Bearer <token>`. `GET /api/auth/me` retourne le compte courant. `POST /api/auth/change-password` change le mot de passe (12 caractères minimum). Un administrateur peut créer des comptes via `POST /api/auth/register`, lister les utilisateurs avec `GET /api/users` et changer rôle ou statut via `PATCH /api/users/:id`; l’inscription publique est désactivée.

Rôles: `ADMIN`, `OPERATEUR`, `TECHNICIEN`, `LECTEUR`. Les rôles de lecture peuvent consulter les ressources. Écriture: administrateur, opérateur ou technicien. Suppression: administrateur uniquement.

## Routes ressources

Les routes partagent un CRUD REST protégé par JWT:

- `GET /api/<ressource>?page=1&limit=25` (maximum 100; pagination)
- `GET /api/<ressource>/:id`
- `POST /api/<ressource>`
- `PATCH /api/<ressource>/:id`
- `DELETE /api/<ressource>/:id` (ADMIN)

Ressources: `substations`, `feeders`, `departs`, `cabins`, `subscribers`, `equipment`, `receivers`, `manoeuvres`, `manoeuvreSteps`, `manoeuvreFeeders`, `incidents`, `cabinDisturbances`, `departDisturbances`, `hourlyReadings`, `cabinReadings`, `energyRecords`, `maintenance`.

Les paramètres `where` acceptent un objet JSON Prisma pour filtrer. Les champs date attendent des dates ISO 8601. Les statuts du poste et du départ gardent les libellés du frontend: `En service`, `Maintenance`, `Hors service`, `Sous tension`, `Hors tension`, `Délesté`, `En défaillance`. Les champs de relation utilisent les identifiants numériques: `substationId`, `feederId`, `cabinId` pour un abonné et `cabineId` pour les relevés/maintenances rattachés à une cabine. Pour créer un abonné, transmettre `equipements` (nom, `puissanceWatts`, `quantite`); l’API vérifie que la cabine appartient au poste et recalcule `installedPower` en kW. Toute création, modification ou suppression individuelle d’un équipement recalcule également cette puissance. `HourlyReleve.values` est un objet JSON indexé par heure.

## Statistiques

- `GET /api/analytics/dashboard`: volumes principaux et incidents en cours.
- `GET /api/analytics/feeders/:id/stats`: moyenne et maximum des valeurs relevées du feeder.
- `GET /api/analytics/cabins/:id/stats`: caractéristiques et historique de maintenance d’une cabine.
- `GET /api/analytics/peak-load`: pointe, moyenne et total des valeurs des relevés (filtres optionnels `substationId`, `feederId`).

## Modélisation

- Un poste possède plusieurs feeders, départs indirectement via feeder, cabines, incidents et relevés.
- Un abonné est rattaché à un poste et à une cabine; ses équipements et récepteurs sont des lignes distinctes qui lui appartiennent.
- Les manœuvres possèdent des étapes et des feeders concernés; `POST /api/manoeuvres` accepte les tableaux imbriqués `steps` et `feeders` et vérifie que chaque nom de feeder existe sur le poste sélectionné. Les étapes peuvent ensuite être gérées avec `manoeuvreSteps` et les feeders concernés avec `manoeuvreFeeders`.
- Les perturbations de cabine et de départ référencent les équipements correspondants et conservent séparément les dates et heures d’apparition/remise. Les récepteurs et équipements d’un abonné sont stockés séparément; les relevés de cabine et de feeder alimentent les statistiques calculées.
- Les données historiques (incidents, relevés horaires, énergie et maintenance) conservent leur auteur ou leur rattachement métier.

## Import des données historiques SNEL

`prisma/legacy-data.json` contient les données exportées du dump SQL. Le seed traduit les associations récepteur-abonné en lignes `Recepteur` appartenant à l’abonné et développe la quantité historique en plusieurs lignes, conformément au modèle courant. Si un relevé donne un poste existant et un nom de feeder absent du référentiel, le seed crée un feeder à ce poste avec le libellé source exact; les caractéristiques électriques absentes restent marquées « Non renseigné » ou à `0` lorsque le modèle impose une valeur numérique. Les associations sans relation métier défendable restent dans ce JSON. Les étapes et feeders de manœuvre sans en-tête correspondant sont ignorés pendant l’import relationnel. Les anciennes tables `users` et `user_account` ne sont jamais exportées ni importées.

Après configuration de `DATABASE_URL` et `SEED_ADMIN_PASSWORD`, appliquer les migrations puis lancer `npm run prisma:seed`. Le seed est réexécutable et préserve les identifiants historiques lorsqu’ils sont présents.

Pour auditer les correspondances qui ne peuvent pas être importées sans inventer de relation, lancer `npm run prisma:audit-legacy`. Le rapport `prisma/legacy-mapping-review.json` liste les clés orphelines, les postes manquants et les tables historiques sans modèle dédié; il est régénérable à partir du JSON source et des correspondances manuelles.

Les corrections métier confirmées se déclarent dans `prisma/legacy-mapping-overrides.json`, puis le seed est relancé. `cabinSubstationByLegacyId` relie une cabine source au `Substation.id` cible; `receiverSubscriberByLegacyId` relie un ancien identifiant d’abonné au `Abonne.id` cible; `disturbanceCabinByLegacyId` et `maintenanceCabinByLegacyId` attendent un `Cabine.id`; `manoeuvreCodeAliases` relie un code d’étape/feeder historique au code d’un en-tête de manœuvre importé. Le seed vérifie l’existence des cibles avant d’insérer les relations.

`installedPower` est recalculé à la création ou à la modification des équipements d’un abonné. `clientType` reste fourni par le client, car les règles de classification métier SNEL ne sont pas précisées.

## Notes de production

Utiliser HTTPS, conserver `JWT_SECRET` hors du dépôt, restreindre `CORS_ORIGIN`, exécuter les migrations depuis le pipeline de déploiement (`npm run prisma:migrate:deploy`) et sauvegarder PostgreSQL. Les entrées sont limitées à 2 Mo; les erreurs de contrainte de relation et d’unicité sont traduites en réponses HTTP compréhensibles.

## Organisation du code

Chaque entité possède son propre fichier modèle avec validation Zod dans `src/models`, son service dans `src/services/resources`, son contrôleur dans `src/controllers` et son routeur dans `src/routes/resources`. `src/routes/resource.routes.ts` ne fait que monter les routeurs dédiés. Les règles et utilitaires communs CRUD sont centralisés dans `src/core`; les services spécialisés (authentification, abonnés et statistiques) restent dans `src/services`.


Des exemples complets de création d’abonné, de manœuvre et de relevé se trouvent dans [docs/API_EXAMPLES.md](docs/API_EXAMPLES.md).
