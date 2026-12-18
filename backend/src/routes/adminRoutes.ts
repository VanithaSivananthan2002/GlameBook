import { Router } from 'express';
import {
  approveOrRejectArtist,
  getDashboardStats,
  listAllArtists,
  listAllBookings,
  listAllPayments,
  listAllRentals,
  listAllReviews,
  listUsers,
  toggleUserActive,
  triggerReminders,
} from '../controllers/adminController';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', listUsers);
router.patch('/users/:id/toggle-active', toggleUserActive);
router.get('/artists', listAllArtists);
router.patch('/artists/:id/approval', approveOrRejectArtist);
router.get('/bookings', listAllBookings);
router.get('/rentals', listAllRentals);
router.get('/payments', listAllPayments);
router.get('/reviews', listAllReviews);
router.post('/reminders/run', triggerReminders);

export default router;
