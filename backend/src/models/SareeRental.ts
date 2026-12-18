import mongoose, { Document, Schema, Types } from 'mongoose';

export type RentalStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Collected'
  | 'Returned'
  | 'Completed'
  | 'Cancelled';

export type DepositStatus = 'pending' | 'held' | 'refunded' | 'partially_refunded' | 'forfeited';

export interface ISareeRental extends Document {
  rentalCode: string;
  customerId: Types.ObjectId;
  sareeId: Types.ObjectId;
  bridalPackageId?: Types.ObjectId;
  startDate: string; // YYYY-MM-DD
  returnDate: string; // YYYY-MM-DD
  durationDays: number;
  dailyRate: number;
  rentalTotal: number;
  securityDeposit: number;
  additionalCharges: number;
  totalPayable: number;
  paidAmount: number;
  depositStatus: DepositStatus;
  refundAmount: number;
  returnCondition: 'pending' | 'good' | 'damaged' | 'late';
  damageNotes?: string;
  lateFee: number;
  collectionDate?: Date;
  actualReturnDate?: Date;
  reminderSent: boolean;
  overdueNotified: boolean;
  deliveryAddress?: string;
  notes?: string;
  status: RentalStatus;
  createdAt: Date;
  updatedAt: Date;
}

const SareeRentalSchema = new Schema<ISareeRental>(
  {
    rentalCode: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sareeId: { type: Schema.Types.ObjectId, ref: 'Saree', required: true },
    bridalPackageId: { type: Schema.Types.ObjectId, ref: 'BridalPackage' },
    startDate: { type: String, required: true },
    returnDate: { type: String, required: true },
    durationDays: { type: Number, required: true, min: 1 },
    dailyRate: { type: Number, required: true, min: 0 },
    rentalTotal: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, required: true, min: 0 },
    additionalCharges: { type: Number, default: 0, min: 0 },
    totalPayable: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    depositStatus: {
      type: String,
      enum: ['pending', 'held', 'refunded', 'partially_refunded', 'forfeited'],
      default: 'pending',
    },
    refundAmount: { type: Number, default: 0, min: 0 },
    returnCondition: {
      type: String,
      enum: ['pending', 'good', 'damaged', 'late'],
      default: 'pending',
    },
    damageNotes: { type: String, default: '' },
    lateFee: { type: Number, default: 0, min: 0 },
    collectionDate: { type: Date },
    actualReturnDate: { type: Date },
    reminderSent: { type: Boolean, default: false },
    overdueNotified: { type: Boolean, default: false },
    deliveryAddress: { type: String, default: '' },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Collected', 'Returned', 'Completed', 'Cancelled'],
      default: 'Pending',
    },
  },
  {
    timestamps: true,
    collection: 'SareeRentals',
  }
);

SareeRentalSchema.index({ sareeId: 1, startDate: 1, returnDate: 1, status: 1 });
SareeRentalSchema.index({ customerId: 1, createdAt: -1 });
SareeRentalSchema.index({ status: 1, returnDate: 1 });

export const SareeRental = mongoose.model<ISareeRental>('SareeRental', SareeRentalSchema);
