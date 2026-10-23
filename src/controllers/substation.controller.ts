import { createResourceController } from '../core/resource.controller';
import { substationService } from '../services/resources/substation.service';
export const substationController = createResourceController(substationService);
