import { createResourceController } from '../core/resource.controller';
import { equipementService } from '../services/resources/equipement.service';
export const equipementController = createResourceController(equipementService);
