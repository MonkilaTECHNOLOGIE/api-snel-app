import { NextFunction, Request, Response } from 'express';
import { auditService } from '../services/audit.service';

export const auditController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try { res.json(await auditService.list(req.query)); } catch (error) { next(error); }
  }
};
