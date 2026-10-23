import { createResourceController } from '../core/resource.controller';
import { perturbationdepartService } from '../services/resources/perturbation-depart.service';
export const perturbationdepartController = createResourceController(perturbationdepartService);
