import { Router } from 'express';
import {
  calculatePackageQuote,
  createPackage,
  deletePackage,
  getPackageById,
  listPackages,
  updatePackage,
} from '../controllers/packageController';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { bridalPackageSchema } from '../validators/schemas';

const router = Router();

router.get('/', listPackages);
router.get('/:id', getPackageById);
router.post('/:id/quote', calculatePackageQuote);
router.post('/', authenticate, authorizeRoles('admin'), validateBody(bridalPackageSchema), createPackage);
router.put('/:id', authenticate, authorizeRoles('admin'), validateBody(bridalPackageSchema.partial()), updatePackage);
router.delete('/:id', authenticate, authorizeRoles('admin'), deletePackage);

export default router;
