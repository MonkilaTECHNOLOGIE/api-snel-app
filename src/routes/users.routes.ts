import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth';
import { userController } from '../controllers/user.controller';
const router = Router();
router.use(authenticate, authorize(Role.ADMIN));
router.get('/', userController.list);
router.patch('/:id', userController.update);
export default router;
