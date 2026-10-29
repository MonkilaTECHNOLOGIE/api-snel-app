import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth';
import { auditController } from '../controllers/audit.controller';

const router = Router();
router.use(authenticate, authorize(Role.ADMIN));
router.get('/', auditController.list);
export default router;
