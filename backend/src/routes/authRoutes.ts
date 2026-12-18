import { Router } from 'express';
import {
  getMe,
  login,
  register,
  registerPushToken,
  updateMe,
} from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  loginSchema,
  pushTokenSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/schemas';

const router = Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.get('/me', authenticate, getMe);
router.put('/me', authenticate, validateBody(updateProfileSchema), updateMe);
router.post('/push-token', authenticate, validateBody(pushTokenSchema), registerPushToken);

export default router;
