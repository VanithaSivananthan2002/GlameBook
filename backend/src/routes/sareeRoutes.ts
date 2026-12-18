import { Router } from 'express';
import {
  checkSareeDates,
  createSaree,
  deleteSaree,
  getSareeById,
  listSarees,
  updateSaree,
} from '../controllers/sareeController';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { sareeSchema } from '../validators/schemas';

const router = Router();

router.get('/', listSarees);
router.get('/:id/availability', checkSareeDates);
router.get('/:id', getSareeById);
router.post('/', authenticate, authorizeRoles('admin'), validateBody(sareeSchema), createSaree);
router.put('/:id', authenticate, authorizeRoles('admin'), validateBody(sareeSchema.partial()), updateSaree);
router.delete('/:id', authenticate, authorizeRoles('admin'), deleteSaree);

export default router;
