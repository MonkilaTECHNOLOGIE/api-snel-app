import { createResourceService } from '../../core/resource.service';
import { departModel } from '../../models/depart.model';
export const departService = createResourceService(departModel);
