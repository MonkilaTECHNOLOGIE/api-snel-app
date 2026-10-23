import { createResourceController } from '../core/resource.controller';
import { maintenancerecordService } from '../services/resources/maintenance-record.service';
export const maintenancerecordController = createResourceController(maintenancerecordService);
