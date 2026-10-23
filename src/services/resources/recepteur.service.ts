import { createResourceService } from '../../core/resource.service';
import { recepteurModel } from '../../models/recepteur.model';
export const recepteurService = createResourceService(recepteurModel);
