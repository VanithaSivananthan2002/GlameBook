import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(20),
  role: z.enum(['customer', 'artist']).optional().default('customer'),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  // Optional artist registration fields
  bio: z.string().trim().max(1000).optional(),
  experienceYears: z.number().min(0).max(60).optional(),
  studioAddress: z.string().trim().max(300).optional(),
  specialties: z.array(z.string().trim()).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  profileImage: z.string().optional(),
  notificationsEnabled: z.boolean().optional(),
});

export const pushTokenSchema = z.object({
  token: z.string().trim().min(5, 'Push token is required'),
});

export const serviceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.enum([
    'Saree Draping',
    'Saree Pleating',
    'Saree Ironing',
    'Mehndi',
    'Simple Makeup',
    'Bridal Makeup',
  ]),
  description: z.string().trim().min(5).max(1200),
  imageUrl: z.string().trim().min(1),
  basePrice: z.number().min(0),
  durationMinutes: z.number().int().min(15).max(600),
  locationOptions: z.array(z.enum(['studio', 'home_visit'])).min(1),
  isActive: z.boolean().optional().default(true),
});

export const artistProfileUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(100).optional(),
  bio: z.string().trim().max(1000).optional(),
  experienceYears: z.number().min(0).max(60).optional(),
  specialties: z.array(z.string().trim()).optional(),
  studioAddress: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  servicesOffered: z
    .array(
      z.object({
        serviceId: z.string().min(1),
        customPrice: z.number().min(0),
        durationMinutes: z.number().int().min(15),
        studioAvailable: z.boolean().default(true),
        homeVisitAvailable: z.boolean().default(true),
      })
    )
    .optional(),
  workingHours: z
    .array(
      z.object({
        day: z.number().int().min(0).max(6),
        isWorking: z.boolean(),
        startTime: z.string().regex(timeRegex),
        endTime: z.string().regex(timeRegex),
      })
    )
    .optional(),
  blockedDates: z.array(z.string().regex(dateRegex)).optional(),
});

export const createBookingSchema = z.object({
  serviceId: z.string().min(1, 'Service is required'),
  artistId: z.string().optional(),
  additionalServiceIds: z.array(z.string()).optional().default([]),
  bridalPackageId: z.string().optional(),
  bookingDate: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
  startTime: z.string().regex(timeRegex, 'Start time must be HH:mm'),
  locationType: z.enum(['studio', 'home_visit']),
  serviceAddress: z.string().trim().min(3, 'Service address is required'),
  customerName: z.string().trim().min(2, 'Customer name is required'),
  customerPhone: z.string().trim().min(7, 'Customer phone is required'),
  notes: z.string().max(1000).optional().default(''),
  payAdvanceOnly: z.boolean().optional().default(true),
});

export const sareeSchema = z.object({
  sareeCode: z.string().trim().min(2).max(30).optional(),
  name: z.string().trim().min(2).max(150),
  category: z.enum([
    'Bridal Sarees',
    'Kanchipuram Sarees',
    'Silk Sarees',
    'Traditional Sarees',
    'Party Wear Sarees',
    'Reception Sarees',
  ]),
  description: z.string().trim().min(5).max(1500),
  images: z.array(z.object({ url: z.string().min(1), publicId: z.string().optional() })).min(1),
  colour: z.string().trim().min(2).max(60),
  material: z.string().trim().min(2).max(80),
  design: z.string().trim().max(120).optional().default(''),
  sizeOrLength: z.string().trim().min(2).max(100),
  rentalPricePerDay: z.number().min(0),
  securityDeposit: z.number().min(0),
  status: z.enum(['available', 'rented', 'maintenance', 'unavailable']).optional().default('available'),
  rentalTerms: z.string().trim().max(1000).optional(),
});

export const createRentalSchema = z.object({
  sareeId: z.string().min(1, 'Saree ID is required'),
  bridalPackageId: z.string().optional(),
  startDate: z.string().regex(dateRegex, 'Start date must be YYYY-MM-DD'),
  returnDate: z.string().regex(dateRegex, 'Return date must be YYYY-MM-DD'),
  deliveryAddress: z.string().trim().max(300).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
});

export const bridalPackageSchema = z.object({
  name: z.string().trim().min(2).max(150),
  tierNumber: z.number().int().min(1),
  description: z.string().trim().min(5).max(1500),
  imageUrl: z.string().min(1),
  includedServiceIds: z.array(z.string()).min(1),
  includesSareeRental: z.boolean().default(false),
  allowedSareeCategories: z.array(z.string()).optional().default([]),
  customizableAddOnServiceIds: z.array(z.string()).optional().default([]),
  basePrice: z.number().min(0),
  discountAmount: z.number().min(0).default(0),
  highlights: z.array(z.string()).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

export const createPaymentSchema = z.object({
  bookingId: z.string().optional(),
  rentalId: z.string().optional(),
  paymentMethod: z.enum(['cash', 'bank_transfer', 'payhere']),
  paymentType: z.enum(['advance', 'full', 'deposit', 'balance']),
  amount: z.number().positive('Amount must be greater than 0'),
  bankTransferReference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const createReviewSchema = z.object({
  artistId: z.string().optional(),
  serviceId: z.string().optional(),
  sareeId: z.string().optional(),
  bookingId: z.string().optional(),
  rentalId: z.string().optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, 'Review comment is required').max(1000),
  isComplaint: z.boolean().optional().default(false),
});
