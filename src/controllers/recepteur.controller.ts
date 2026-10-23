import { createResourceController } from '../core/resource.controller';
import { recepteurService } from '../services/resources/recepteur.service';
export const recepteurController = createResourceController(recepteurService);
