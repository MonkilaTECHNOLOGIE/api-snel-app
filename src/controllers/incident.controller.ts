import { createResourceController } from '../core/resource.controller';
import { incidentService } from '../services/resources/incident.service';
export const incidentController = createResourceController(incidentService);
