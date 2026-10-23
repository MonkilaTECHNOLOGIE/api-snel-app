import { createResourceService } from '../../core/resource.service';
import { substationModel } from '../../models/substation.model';
export const substationService = createResourceService(substationModel);
