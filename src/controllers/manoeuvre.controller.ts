import { createResourceController } from '../core/resource.controller';
import { manoeuvreService } from '../services/resources/manoeuvre.service';
export const manoeuvreController = createResourceController(manoeuvreService);
