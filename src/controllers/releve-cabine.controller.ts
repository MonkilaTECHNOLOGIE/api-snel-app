import { createResourceController } from '../core/resource.controller';
import { relevecabineService } from '../services/resources/releve-cabine.service';
export const relevecabineController = createResourceController(relevecabineService);
