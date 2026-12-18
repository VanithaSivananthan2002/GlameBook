import mongoose, { Document, Schema, Types } from 'mongoose';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'payhere';
export type PaymentType = 'advance' | 'full' | 'deposit' | 'balance' | 'refund';
export type PaymentStatus = 'pending' | 'verified' | 'failed' | 'refunded';

export interface IPayment extends Document {
  paymentCode: string;
  customerId: Types.ObjectId;
  bookingId?: Types.ObjectId;
  rentalId?: Types.ObjectId;
  paymentMethod: PaymentMethod;
  paymentType: PaymentType;
  breakdown: {
    serviceCharges: number;
    sareeRentalCharges: number;
    securityDeposit: number;
    additionalCharges: number;
    refundAmount: number;
  };
  amount: number;
  currency: string;
  status: PaymentStatus;
  payhereOrderId?: string;
  payherePaymentId?: string;
  payhereStatusCode?: string;
  bankTransferReference?: string;
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    paymentCode: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'ServiceBooking' },
    rentalId: { type: Schema.Types.ObjectId, ref: 'SareeRental' },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'payhere'],
      required: true,
    },
    paymentType: {
      type: String,
      enum: ['advance', 'full', 'deposit', 'balance', 'refund'],
      required: true,
    },
    breakdown: {
      serviceCharges: { type: Number, default: 0, min: 0 },
      sareeRentalCharges: { type: Number, default: 0, min: 0 },
      securityDeposit: { type: Number, default: 0, min: 0 },
      additionalCharges: { type: Number, default: 0, min: 0 },
      refundAmount: { type: Number, default: 0, min: 0 },
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'LKR' },
    status: {
      type: String,
      enum: ['pending', 'verified', 'failed', 'refunded'],
      default: 'pending',
    },
    payhereOrderId: { type: String, default: '' },
    payherePaymentId: { type: String, default: '' },
    payhereStatusCode: { type: String, default: '' },
    bankTransferReference: { type: String, default: '' },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    notes: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'Payments',
  }
);

PaymentSchema.index({ customerId: 1, createdAt: -1 });
PaymentSchema.index({ bookingId: 1 });
PaymentSchema.index({ rentalId: 1 });
PaymentSchema.index({ payhereOrderId: 1 });
PaymentSchema.index({ status: 1, paymentMethod: 1 });

export const Payment = mongoose.model<IPayment>('Payment', PaymentSchema);
