import { Router } from 'express';
import {
  createService,
  deleteService,
  getServiceById,
  listServices,
  updateService,
} from '../controllers/serviceController';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { serviceSchema } from '../validators/schemas';

const router = Router();

router.get('/', listServices);
router.get('/:id', getServiceById);
router.post('/', authenticate, authorizeRoles('admin'), validateBody(serviceSchema), createService);
router.put('/:id', authenticate, authorizeRoles('admin'), validateBody(serviceSchema.partial()), updateService);
router.delete('/:id', authenticate, authorizeRoles('admin'), deleteService);

export default router;
