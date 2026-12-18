export type UserRole = 'customer' | 'artist' | 'admin';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  profileImage?: string;
  address?: string;
  city?: string;
  isActive?: boolean;
  notificationsEnabled?: boolean;
}

export interface BeautyService {
  _id: string;
  name: string;
  category:
    | 'Saree Draping'
    | 'Saree Pleating'
    | 'Saree Ironing'
    | 'Mehndi'
    | 'Simple Makeup'
    | 'Bridal Makeup';
  description: string;
  imageUrl: string;
  basePrice: number;
  durationMinutes: number;
  locationOptions: ('studio' | 'home_visit')[];
  isActive: boolean;
}

export interface WorkingHour {
  day: number;
  isWorking: boolean;
  startTime: string;
  endTime: string;
}

export interface ArtistServiceOffered {
  serviceId: BeautyService | string;
  customPrice: number;
  durationMinutes: number;
  studioAvailable: boolean;
  homeVisitAvailable: boolean;
}

export interface PortfolioImage {
  _id?: string;
  url: string;
  caption?: string;
  category?: string;
}

export interface ArtistProfile {
  _id: string;
  userId: User | string;
  displayName: string;
  bio: string;
  experienceYears: number;
  specialties: string[];
  servicesOffered: ArtistServiceOffered[];
  portfolioImages: PortfolioImage[];
  studioAddress: string;
  city: string;
  workingHours: WorkingHour[];
  blockedDates: string[];
  approvalStatus: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  ratingAverage: number;
  reviewCount: number;
  totalCompletedBookings: number;
  totalEarnings: number;
}

export type BookingStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export interface ServiceBooking {
  _id: string;
  bookingCode: string;
  customerId: User | string;
  artistId?: ArtistProfile | string;
  serviceId: BeautyService | string;
  additionalServiceIds?: (BeautyService | string)[];
  bridalPackageId?: BridalPackage | string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  locationType: 'studio' | 'home_visit';
  serviceAddress: string;
  customerName: string;
  customerPhone: string;
  notes?: string;
  status: BookingStatus;
  totalAmount: number;
  advanceAmount: number;
  paidAmount: number;
  paymentStatus: 'unpaid' | 'advance_paid' | 'paid';
  cancellationReason?: string;
  createdAt: string;
}

export interface Saree {
  _id: string;
  sareeCode: string;
  name: string;
  category: string;
  description: string;
  images: Array<{ url: string; publicId?: string }>;
  colour: string;
  material: string;
  design?: string;
  sizeOrLength: string;
  rentalPricePerDay: number;
  securityDeposit: number;
  status: 'available' | 'rented' | 'maintenance' | 'unavailable';
  rentalTerms: string;
  ratingAverage: number;
  reviewCount: number;
}

export interface SareeRental {
  _id: string;
  rentalCode: string;
  customerId: User | string;
  sareeId: Saree | string;
  startDate: string;
  returnDate: string;
  durationDays: number;
  dailyRate: number;
  rentalTotal: number;
  securityDeposit: number;
  additionalCharges: number;
  totalPayable: number;
  paidAmount: number;
  depositStatus: 'pending' | 'held' | 'refunded' | 'partially_refunded' | 'forfeited';
  refundAmount: number;
  returnCondition: 'pending' | 'good' | 'damaged' | 'late';
  damageNotes?: string;
  lateFee: number;
  deliveryAddress?: string;
  status: 'Pending' | 'Confirmed' | 'Collected' | 'Returned' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface BridalPackage {
  _id: string;
  name: string;
  tierNumber: number;
  description: string;
  imageUrl: string;
  includedServiceIds: BeautyService[];
  includesSareeRental: boolean;
  allowedSareeCategories: string[];
  customizableAddOnServiceIds: BeautyService[];
  basePrice: number;
  discountAmount: number;
  highlights: string[];
  isActive: boolean;
}

export interface PaymentRecord {
  _id: string;
  paymentCode: string;
  customerId: User | string;
  bookingId?: ServiceBooking | string;
  rentalId?: SareeRental | string;
  paymentMethod: 'cash' | 'bank_transfer' | 'payhere';
  paymentType: 'advance' | 'full' | 'deposit' | 'balance' | 'refund';
  breakdown: {
    serviceCharges: number;
    sareeRentalCharges: number;
    securityDeposit: number;
    additionalCharges: number;
    refundAmount: number;
  };
  amount: number;
  currency: string;
  status: 'pending' | 'verified' | 'failed' | 'refunded';
  payhereOrderId?: string;
  bankTransferReference?: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  body: string;
  type: string;
  referenceType?: string;
  referenceId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ReviewItem {
  _id: string;
  customerId: { _id: string; name: string; profileImage?: string } | string;
  artistId?: { _id: string; displayName: string } | string;
  sareeId?: { _id: string; name: string; sareeCode?: string } | string;
  rating: number;
  comment: string;
  isComplaint: boolean;
  adminStatus: 'approved' | 'flagged' | 'hidden';
  adminReply?: string;
  createdAt: string;
}
