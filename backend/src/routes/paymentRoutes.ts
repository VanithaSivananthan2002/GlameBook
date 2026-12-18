import { Router } from 'express';
import {
  confirmPayHereSandbox,
  getMyPayments,
  getPaymentSummary,
  initiatePayment,
  payhereNotifyWebhook,
  verifyOrRefundPayment,
} from '../controllers/paymentController';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createPaymentSchema } from '../validators/schemas';

const router = Router();

// Public server-to-server PayHere IPN callback (verified via MD5 signature)
router.post('/payhere/notify', payhereNotifyWebhook);

router.use(authenticate);

router.get('/summary', getPaymentSummary);
router.get('/my', getMyPayments);
router.post('/', validateBody(createPaymentSchema), initiatePayment);
router.post('/:id/payhere-sandbox-confirm', confirmPayHereSandbox);
router.patch('/:id/verify', authorizeRoles('admin'), verifyOrRefundPayment);

export default router;
