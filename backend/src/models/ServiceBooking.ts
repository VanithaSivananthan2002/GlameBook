import mongoose, { Document, Schema, Types } from 'mongoose';

export type BookingStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export interface IServiceBooking extends Document {
  bookingCode: string;
  customerId: Types.ObjectId;
  artistId?: Types.ObjectId;
  targetArtistIds: Types.ObjectId[];
  rejectedByArtistIds: Types.ObjectId[];
  serviceId: Types.ObjectId;
  additionalServiceIds: Types.ObjectId[];
  bridalPackageId?: Types.ObjectId;
  bookingDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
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
  cancelledBy?: Types.ObjectId;
  cancelledAt?: Date;
  reminderSent: boolean;
  statusHistory: Array<{
    status: BookingStatus;
    changedAt: Date;
    changedBy?: Types.ObjectId;
    note?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceBookingSchema = new Schema<IServiceBooking>(
  {
    bookingCode: { type: String, required: true, unique: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    artistId: { type: Schema.Types.ObjectId, ref: 'Artist' },
    targetArtistIds: [{ type: Schema.Types.ObjectId, ref: 'Artist' }],
    rejectedByArtistIds: [{ type: Schema.Types.ObjectId, ref: 'Artist' }],
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    additionalServiceIds: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
    bridalPackageId: { type: Schema.Types.ObjectId, ref: 'BridalPackage' },
    bookingDate: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    locationType: { type: String, enum: ['studio', 'home_visit'], required: true },
    serviceAddress: { type: String, required: true, trim: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'],
      default: 'Pending',
    },
    totalAmount: { type: Number, required: true, min: 0 },
    advanceAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'advance_paid', 'paid'],
      default: 'unpaid',
    },
    cancellationReason: { type: String, default: '' },
    cancelledBy: { type: Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: { type: Date },
    reminderSent: { type: Boolean, default: false },
    statusHistory: [
      {
        status: {
          type: String,
          enum: ['Pending', 'Accepted', 'Rejected', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'],
          required: true,
        },
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        note: { type: String, default: '' },
      },
    ],
  },
  {
    timestamps: true,
    collection: 'ServiceBookings',
  }
);

ServiceBookingSchema.index({ artistId: 1, bookingDate: 1, status: 1 });
ServiceBookingSchema.index({ customerId: 1, createdAt: -1 });
ServiceBookingSchema.index({ targetArtistIds: 1, status: 1 });

export const ServiceBooking = mongoose.model<IServiceBooking>('ServiceBooking', ServiceBookingSchema);
