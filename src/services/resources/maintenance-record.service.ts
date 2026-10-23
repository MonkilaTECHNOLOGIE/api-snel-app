import { createResourceService } from '../../core/resource.service';
import { maintenancerecordModel } from '../../models/maintenance-record.model';
export const maintenancerecordService = createResourceService(maintenancerecordModel);
