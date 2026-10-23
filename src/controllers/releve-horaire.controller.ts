import { createResourceController } from '../core/resource.controller';
import { relevehoraireService } from '../services/resources/releve-horaire.service';
export const relevehoraireController = createResourceController(relevehoraireService);
