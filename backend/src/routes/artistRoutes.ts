import { Router } from 'express';
import {
  addPortfolioImage,
  getArtistById,
  getMyArtistProfile,
  listArtists,
  removePortfolioImage,
  updateMyArtistProfile,
} from '../controllers/artistController';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { artistProfileUpdateSchema } from '../validators/schemas';

const router = Router();

router.get('/', listArtists);
router.get('/me/profile', authenticate, authorizeRoles('artist'), getMyArtistProfile);
router.put(
  '/me/profile',
  authenticate,
  authorizeRoles('artist'),
  validateBody(artistProfileUpdateSchema),
  updateMyArtistProfile
);
router.post('/me/portfolio', authenticate, authorizeRoles('artist'), addPortfolioImage);
router.delete('/me/portfolio/:imageId', authenticate, authorizeRoles('artist'), removePortfolioImage);
router.get('/:id', getArtistById);

export default router;
