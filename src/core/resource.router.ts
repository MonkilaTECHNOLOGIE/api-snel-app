import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth';
export function createResourceRouter(controller: any) {
  const router = Router(); router.use(authenticate);
  router.get('/', controller.list); router.get('/:id', controller.get);
  router.post('/', authorize(Role.ADMIN,Role.OPERATEUR,Role.TECHNICIEN), controller.create);
  router.patch('/:id', authorize(Role.ADMIN,Role.OPERATEUR,Role.TECHNICIEN), controller.update);
  router.delete('/:id', authorize(Role.ADMIN), controller.remove);
  return router;
}
