import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  getBookingById,
  getMyBookings,
  respondToBooking,
  updateBookingStatus,
} from '../controllers/bookingController';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createBookingSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate);

router.post('/', authorizeRoles('customer', 'admin'), validateBody(createBookingSchema), createBooking);
router.get('/my', getMyBookings);
router.get('/:id', getBookingById);
router.post('/:id/respond', authorizeRoles('artist'), respondToBooking);
router.patch('/:id/status', authorizeRoles('artist', 'admin'), updateBookingStatus);
router.post('/:id/cancel', cancelBooking);

export default router;
