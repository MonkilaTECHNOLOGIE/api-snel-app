import { createResourceService } from '../../core/resource.service';
import { cabineModel } from '../../models/cabine.model';
export const cabineService = createResourceService(cabineModel);
