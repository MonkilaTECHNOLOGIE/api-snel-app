import { NextFunction, Request, Response } from 'express';
import { parseId } from './resource.service';
export function createResourceController(service: any) {
  return {
    list: async (req: Request, res: Response, next: NextFunction) => { try { res.json(await service.list(req.query)); } catch (e) { next(e); } },
    get: async (req: Request, res: Response, next: NextFunction) => { try { res.json(await service.get(parseId(req.params.id))); } catch (e) { next(e); } },
    create: async (req: Request & { user?: { id: number } }, res: Response, next: NextFunction) => { try { res.status(201).json(await service.create(req.body, req.user!.id)); } catch (e) { next(e); } },
    update: async (req: Request, res: Response, next: NextFunction) => { try { res.json(await service.update(parseId(req.params.id), req.body)); } catch (e) { next(e); } },
    remove: async (req: Request, res: Response, next: NextFunction) => { try { await service.remove(parseId(req.params.id)); res.status(204).send(); } catch (e) { next(e); } },
  };
}
