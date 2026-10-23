import { createResourceController } from '../core/resource.controller';
import { energyrecordService } from '../services/resources/energy-record.service';
export const energyrecordController = createResourceController(energyrecordService);
