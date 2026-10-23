import { createResourceService } from '../../core/resource.service';
import { feederModel } from '../../models/feeder.model';
export const feederService = createResourceService(feederModel);
