import { Router } from 'express';
import { createReview, listReviews, moderateReview } from '../controllers/reviewController';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createReviewSchema } from '../validators/schemas';

const router = Router();

router.get('/', listReviews);
router.post('/', authenticate, authorizeRoles('customer'), validateBody(createReviewSchema), createReview);
router.patch('/:id/moderate', authenticate, authorizeRoles('admin'), moderateReview);

export default router;
