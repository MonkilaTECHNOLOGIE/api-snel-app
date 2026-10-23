import { createResourceService } from '../../core/resource.service';
import { incidentModel } from '../../models/incident.model';
export const incidentService = createResourceService(incidentModel);
