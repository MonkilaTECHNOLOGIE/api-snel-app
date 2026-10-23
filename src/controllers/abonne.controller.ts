import { createResourceController } from '../core/resource.controller';
import { abonneService } from '../services/resources/abonne.service';
export const abonneController = createResourceController(abonneService);
