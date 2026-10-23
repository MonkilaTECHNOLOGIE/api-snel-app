import { createResourceService } from '../../core/resource.service';
import { manoeuvrestepModel } from '../../models/manoeuvre-step.model';
export const manoeuvrestepService = createResourceService(manoeuvrestepModel);
