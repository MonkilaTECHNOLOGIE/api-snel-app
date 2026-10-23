import { createResourceController } from '../core/resource.controller';
import { manoeuvrestepService } from '../services/resources/manoeuvre-step.service';
export const manoeuvrestepController = createResourceController(manoeuvrestepService);
