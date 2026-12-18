import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import adminRoutes from './routes/adminRoutes';
import artistRoutes from './routes/artistRoutes';
import authRoutes from './routes/authRoutes';
import bookingRoutes from './routes/bookingRoutes';
import notificationRoutes from './routes/notificationRoutes';
import packageRoutes from './routes/packageRoutes';
import paymentRoutes from './routes/paymentRoutes';
import rentalRoutes from './routes/rentalRoutes';
import reviewRoutes from './routes/reviewRoutes';
import sareeRoutes from './routes/sareeRoutes';
import serviceRoutes from './routes/serviceRoutes';
import uploadRoutes from './routes/uploadRoutes';

export function createApp(): express.Application {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl === '*' ? true : env.clientUrl.split(','),
      credentials: true,
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many authentication attempts, please try again later.' },
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'GlamBook API',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/artists', artistRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/sarees', sareeRoutes);
  app.use('/api/rentals', rentalRoutes);
  app.use('/api/packages', packageRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/uploads', uploadRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
