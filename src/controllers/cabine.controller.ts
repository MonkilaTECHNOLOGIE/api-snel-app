import { createResourceController } from '../core/resource.controller';
import { cabineService } from '../services/resources/cabine.service';
export const cabineController = createResourceController(cabineService);
