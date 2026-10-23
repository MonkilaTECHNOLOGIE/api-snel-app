import { NextFunction, Request, Response } from 'express';
import { userService } from '../services/resources/user.service';
export const userController = {
  list: async (_req: Request, res: Response, next: NextFunction) => { try { res.json(await userService.list()); } catch (error) { next(error); } },
  update: async (req: Request, res: Response, next: NextFunction) => { try { res.json(await userService.update(req.params.id, req.body)); } catch (error) { next(error); } },
};
