-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'OPERATEUR', 'TECHNICIEN', 'LECTEUR');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'DISABLED');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'LECTEUR',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "substations" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "commune" TEXT NOT NULL,
    "quartier" TEXT NOT NULL,
    "avenue" TEXT NOT NULL,
    "voltageGrid" TEXT NOT NULL,
    "totalCapacity" DOUBLE PRECISION NOT NULL,
    "transformersCount" INTEGER NOT NULL,
    "techType" TEXT NOT NULL,
    "telecomStatus" TEXT NOT NULL,
    "operator" TEXT NOT NULL,
    "transformerBrand" TEXT,
    "fireProtection" TEXT NOT NULL,
    "ventilation" TEXT NOT NULL,
    "commissioningDate" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'En service',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "substations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feeders" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "voltageLevel" TEXT NOT NULL,
    "section" DOUBLE PRECISION NOT NULL,
    "nominalIntensity" DOUBLE PRECISION NOT NULL,
    "commissioningDate" TIMESTAMP(3) NOT NULL,
    "substationId" INTEGER NOT NULL,

    CONSTRAINT "feeders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "departs" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "cellNumber" TEXT NOT NULL,
    "targetZone" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "voltageLevel" TEXT NOT NULL,
    "nominalCurrent" DOUBLE PRECISION NOT NULL,
    "maxCapacity" DOUBLE PRECISION NOT NULL,
    "currentLoad" DOUBLE PRECISION NOT NULL,
    "installationType" TEXT NOT NULL,
    "lengthKm" DOUBLE PRECISION,
    "protectionType" TEXT NOT NULL,
    "cableSection" TEXT,
    "meteringState" TEXT NOT NULL,
    "lastInspectionDate" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Sous tension',
    "feederId" INTEGER NOT NULL,

    CONSTRAINT "departs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cabines" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "commune" TEXT NOT NULL,
    "quartier" TEXT NOT NULL,
    "avenue" TEXT NOT NULL,
    "power" TEXT NOT NULL,
    "voltageLevel" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "regime" TEXT NOT NULL,
    "aeration" TEXT NOT NULL,
    "pavement" TEXT NOT NULL,
    "toiture" TEXT NOT NULL,
    "protectionMT" TEXT NOT NULL,
    "protectionBT" TEXT NOT NULL,
    "brandBT" TEXT,
    "brandMT" TEXT,
    "caliberBT" DOUBLE PRECISION,
    "caliberMT" DOUBLE PRECISION,
    "tgbt" TEXT NOT NULL,
    "inspectionDate" TIMESTAMP(3) NOT NULL,
    "publicFeeder" TEXT,
    "privateFeeder" TEXT,
    "outputCableState" TEXT NOT NULL,
    "cabinState" TEXT NOT NULL,
    "substationId" INTEGER NOT NULL,
    "feederId" INTEGER,

    CONSTRAINT "cabines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "abonnes" (
    "id" SERIAL NOT NULL,
    "fullName" TEXT NOT NULL,
    "avenue" TEXT NOT NULL,
    "ownerName" TEXT NOT NULL,
    "ownerPhone" TEXT,
    "occupantName" TEXT,
    "occupantPhone" TEXT,
    "apartmentsCount" INTEGER NOT NULL,
    "inhabitantsCount" INTEGER NOT NULL,
    "constructionType" TEXT NOT NULL,
    "email" TEXT,
    "policeNumber" TEXT NOT NULL,
    "longitude" DOUBLE PRECISION,
    "latitude" DOUBLE PRECISION,
    "managedConsumer" TEXT NOT NULL,
    "clientType" TEXT,
    "installedPower" DOUBLE PRECISION,
    "connectionType" TEXT NOT NULL,
    "compliance" TEXT NOT NULL,
    "meterType" TEXT NOT NULL,
    "meterNumber" TEXT,
    "substationId" INTEGER NOT NULL,
    "cabinId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "abonnes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipements" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "powerWatts" DOUBLE PRECISION NOT NULL,
    "quantity" INTEGER NOT NULL,
    "subscriberId" INTEGER NOT NULL,

    CONSTRAINT "equipements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recepteurs" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "power" DOUBLE PRECISION NOT NULL,
    "hoursPerDay" DOUBLE PRECISION NOT NULL,
    "consumptionPerDay" DOUBLE PRECISION NOT NULL,
    "subscriberId" INTEGER NOT NULL,

    CONSTRAINT "recepteurs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manoeuvres" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "statusColor" TEXT NOT NULL,
    "travailARealiser" TEXT NOT NULL,
    "etabliePar" TEXT NOT NULL,
    "dateManoeuvre" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'BROUILLON',
    "substationId" INTEGER NOT NULL,
    "createdById" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "manoeuvres_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manoeuvre_steps" (
    "id" SERIAL NOT NULL,
    "position" TEXT NOT NULL,
    "actionDesignation" TEXT NOT NULL,
    "obs" TEXT NOT NULL,
    "executed" BOOLEAN NOT NULL DEFAULT false,
    "heureExecution" TEXT,
    "manoeuvreId" INTEGER NOT NULL,

    CONSTRAINT "manoeuvre_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manoeuvre_feeders" (
    "id" SERIAL NOT NULL,
    "feederName" TEXT NOT NULL,
    "point" TEXT NOT NULL,
    "heure" TEXT NOT NULL,
    "manoeuvreId" INTEGER NOT NULL,

    CONSTRAINT "manoeuvre_feeders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incidents" (
    "id" SERIAL NOT NULL,
    "dateApparition" TIMESTAMP(3) NOT NULL,
    "heureApparition" TEXT NOT NULL,
    "natureIncident" TEXT NOT NULL,
    "affectedFeeder" TEXT NOT NULL,
    "chargeAvant" TEXT,
    "etiquette" TEXT,
    "cause" TEXT NOT NULL,
    "emplacementDefaut" TEXT,
    "dateRemise" TIMESTAMP(3),
    "heureRemise" TEXT,
    "chargeApres" TEXT,
    "consequences" TEXT,
    "travauxEffectues" TEXT,
    "equipe" TEXT,
    "observation" TEXT,
    "isRepairing" BOOLEAN NOT NULL DEFAULT false,
    "substationId" INTEGER NOT NULL,
    "feederId" INTEGER,
    "reportedById" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "incidents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "perturbations_cabine" (
    "id" SERIAL NOT NULL,
    "dateApparition" TIMESTAMP(3) NOT NULL,
    "heureApparition" TEXT NOT NULL,
    "natureIncident" TEXT NOT NULL,
    "cause" TEXT NOT NULL,
    "organeAffecte" TEXT NOT NULL,
    "dateRemise" TIMESTAMP(3),
    "heureRemise" TEXT,
    "travauxEffectues" TEXT,
    "entite" TEXT NOT NULL,
    "retablissement" TEXT NOT NULL,
    "cabineId" INTEGER NOT NULL,

    CONSTRAINT "perturbations_cabine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "perturbations_depart" (
    "id" SERIAL NOT NULL,
    "dateApparition" TIMESTAMP(3) NOT NULL,
    "heureApparition" TEXT NOT NULL,
    "nature" TEXT NOT NULL,
    "cause" TEXT NOT NULL,
    "travauxEffectues" TEXT,
    "dateRemise" TIMESTAMP(3),
    "heureRemise" TEXT,
    "retablissement" TEXT NOT NULL,
    "departId" INTEGER NOT NULL,

    CONSTRAINT "perturbations_depart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hourly_releves" (
    "id" SERIAL NOT NULL,
    "dateReleve" TIMESTAMP(3) NOT NULL,
    "operateur" TEXT NOT NULL,
    "observation" TEXT,
    "values" JSONB NOT NULL,
    "substationId" INTEGER NOT NULL,
    "feederId" INTEGER NOT NULL,
    "recordedById" INTEGER NOT NULL,

    CONSTRAINT "hourly_releves_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cabine_releves" (
    "id" SERIAL NOT NULL,
    "dateReleve" TIMESTAMP(3) NOT NULL,
    "operateur" TEXT NOT NULL,
    "observation" TEXT,
    "values" JSONB NOT NULL,
    "cabineId" INTEGER NOT NULL,
    "recordedById" INTEGER NOT NULL,

    CONSTRAINT "cabine_releves_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "energy_records" (
    "id" SERIAL NOT NULL,
    "period" TEXT NOT NULL,
    "injectedEnergy" DOUBLE PRECISION NOT NULL,
    "consumedEnergy" DOUBLE PRECISION NOT NULL,
    "substationId" INTEGER NOT NULL,
    "feederId" INTEGER NOT NULL,

    CONSTRAINT "energy_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance_records" (
    "id" SERIAL NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" TEXT NOT NULL,
    "technicien" TEXT NOT NULL,
    "statut" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "cabineId" INTEGER NOT NULL,
    "createdById" INTEGER NOT NULL,

    CONSTRAINT "maintenance_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "substations_code_key" ON "substations"("code");

-- CreateIndex
CREATE UNIQUE INDEX "feeders_substationId_name_key" ON "feeders"("substationId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "departs_code_key" ON "departs"("code");

-- CreateIndex
CREATE UNIQUE INDEX "cabines_substationId_name_key" ON "cabines"("substationId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "abonnes_policeNumber_key" ON "abonnes"("policeNumber");

-- CreateIndex
CREATE UNIQUE INDEX "manoeuvres_code_key" ON "manoeuvres"("code");

-- CreateIndex
CREATE UNIQUE INDEX "energy_records_feederId_period_key" ON "energy_records"("feederId", "period");

-- AddForeignKey
ALTER TABLE "feeders" ADD CONSTRAINT "feeders_substationId_fkey" FOREIGN KEY ("substationId") REFERENCES "substations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "departs" ADD CONSTRAINT "departs_feederId_fkey" FOREIGN KEY ("feederId") REFERENCES "feeders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cabines" ADD CONSTRAINT "cabines_substationId_fkey" FOREIGN KEY ("substationId") REFERENCES "substations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cabines" ADD CONSTRAINT "cabines_feederId_fkey" FOREIGN KEY ("feederId") REFERENCES "feeders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "abonnes" ADD CONSTRAINT "abonnes_substationId_fkey" FOREIGN KEY ("substationId") REFERENCES "substations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "abonnes" ADD CONSTRAINT "abonnes_cabinId_fkey" FOREIGN KEY ("cabinId") REFERENCES "cabines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipements" ADD CONSTRAINT "equipements_subscriberId_fkey" FOREIGN KEY ("subscriberId") REFERENCES "abonnes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recepteurs" ADD CONSTRAINT "recepteurs_subscriberId_fkey" FOREIGN KEY ("subscriberId") REFERENCES "abonnes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manoeuvres" ADD CONSTRAINT "manoeuvres_substationId_fkey" FOREIGN KEY ("substationId") REFERENCES "substations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manoeuvres" ADD CONSTRAINT "manoeuvres_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manoeuvre_steps" ADD CONSTRAINT "manoeuvre_steps_manoeuvreId_fkey" FOREIGN KEY ("manoeuvreId") REFERENCES "manoeuvres"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manoeuvre_feeders" ADD CONSTRAINT "manoeuvre_feeders_manoeuvreId_fkey" FOREIGN KEY ("manoeuvreId") REFERENCES "manoeuvres"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_substationId_fkey" FOREIGN KEY ("substationId") REFERENCES "substations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_feederId_fkey" FOREIGN KEY ("feederId") REFERENCES "feeders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "perturbations_cabine" ADD CONSTRAINT "perturbations_cabine_cabineId_fkey" FOREIGN KEY ("cabineId") REFERENCES "cabines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "perturbations_depart" ADD CONSTRAINT "perturbations_depart_departId_fkey" FOREIGN KEY ("departId") REFERENCES "departs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hourly_releves" ADD CONSTRAINT "hourly_releves_substationId_fkey" FOREIGN KEY ("substationId") REFERENCES "substations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hourly_releves" ADD CONSTRAINT "hourly_releves_feederId_fkey" FOREIGN KEY ("feederId") REFERENCES "feeders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hourly_releves" ADD CONSTRAINT "hourly_releves_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cabine_releves" ADD CONSTRAINT "cabine_releves_cabineId_fkey" FOREIGN KEY ("cabineId") REFERENCES "cabines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cabine_releves" ADD CONSTRAINT "cabine_releves_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "energy_records" ADD CONSTRAINT "energy_records_substationId_fkey" FOREIGN KEY ("substationId") REFERENCES "substations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "energy_records" ADD CONSTRAINT "energy_records_feederId_fkey" FOREIGN KEY ("feederId") REFERENCES "feeders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_cabineId_fkey" FOREIGN KEY ("cabineId") REFERENCES "cabines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

