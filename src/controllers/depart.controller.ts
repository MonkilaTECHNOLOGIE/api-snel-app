import { createResourceController } from '../core/resource.controller';
import { departService } from '../services/resources/depart.service';
export const departController = createResourceController(departService);
