import { createResourceController } from '../core/resource.controller';
import { manoeuvrefeederService } from '../services/resources/manoeuvre-feeder.service';
export const manoeuvrefeederController = createResourceController(manoeuvrefeederService);
