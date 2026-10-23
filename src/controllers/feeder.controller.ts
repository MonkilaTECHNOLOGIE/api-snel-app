import { createResourceController } from '../core/resource.controller';
import { feederService } from '../services/resources/feeder.service';
export const feederController = createResourceController(feederService);
