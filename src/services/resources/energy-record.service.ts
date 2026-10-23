import { createResourceService } from '../../core/resource.service';
import { energyrecordModel } from '../../models/energy-record.model';
export const energyrecordService = createResourceService(energyrecordModel);
