import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { cabinStats, dashboard, feederStats } from '../services/analytics.service';

const router = Router();
router.get('/dashboard', async (_req, res, next) => { try { res.json(await dashboard()); } catch (e) { next(e); } });
router.get('/feeders/:id/stats', async (req, res, next) => { try { res.json(await feederStats(z.coerce.number().int().positive().parse(req.params.id))); } catch (e) { next(e); } });
router.get('/cabins/:id/stats', async (req, res, next) => { try { res.json(await cabinStats(z.coerce.number().int().positive().parse(req.params.id))); } catch (e) { next(e); } });
router.get('/peak-load', async (req, res, next) => {
  try {
    const readings = await prisma.hourlyReleve.findMany({ where: { substationId: req.query.substationId ? Number(req.query.substationId) : undefined, feederId: req.query.feederId ? Number(req.query.feederId) : undefined }, include: { substation: true, feeder: true }, orderBy: { dateReleve: 'desc' }, take: 1000 });
    const latestDay = readings[0]?.dateReleve.toISOString().slice(0,10);
    const points = readings.filter(row => row.dateReleve.toISOString().slice(0,10) === latestDay).flatMap(row => Object.entries(row.values as unknown as Record<string, unknown>).map(([hour, raw]) => ({ hourPointe: hour, valeurPointe: Number(raw), dateReleve: row.dateReleve, substation: row.substation.name, feederName: row.feeder.name })).filter(p => Number.isFinite(p.valeurPointe)));
    if (!points.length) return res.json({ heurePointe: null, valeurPointe: 0, moyenneJournee: 0, totalJournee: 0, dateReleve: null, substation: null, feederName: null });
    const peak = points.reduce((a, b) => a.valeurPointe >= b.valeurPointe ? a : b);
    res.json({ ...peak, moyenneJournee: points.reduce((s,p)=>s+p.valeurPointe,0)/points.length, totalJournee: points.reduce((s,p)=>s+p.valeurPointe,0) });
  } catch (e) { next(e); }
});
export default router;
