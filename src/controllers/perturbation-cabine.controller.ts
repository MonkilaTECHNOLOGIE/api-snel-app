import { createResourceController } from '../core/resource.controller';
import { perturbationcabineService } from '../services/resources/perturbation-cabine.service';
export const perturbationcabineController = createResourceController(perturbationcabineService);
