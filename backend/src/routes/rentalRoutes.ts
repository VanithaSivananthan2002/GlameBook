import { Router } from 'express';
import {
  cancelRental,
  createRental,
  getMyRentals,
  getRentalById,
  updateRentalLifecycle,
} from '../controllers/rentalController';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createRentalSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate);

router.post('/', authorizeRoles('customer', 'admin'), validateBody(createRentalSchema), createRental);
router.get('/my', getMyRentals);
router.get('/:id', getRentalById);
router.post('/:id/cancel', cancelRental);
router.patch('/:id/lifecycle', authorizeRoles('admin'), updateRentalLifecycle);

export default router;
