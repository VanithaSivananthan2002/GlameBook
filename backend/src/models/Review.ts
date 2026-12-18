import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IReview extends Document {
  customerId: Types.ObjectId;
  artistId?: Types.ObjectId;
  serviceId?: Types.ObjectId;
  sareeId?: Types.ObjectId;
  bookingId?: Types.ObjectId;
  rentalId?: Types.ObjectId;
  rating: number;
  comment: string;
  isComplaint: boolean;
  adminStatus: 'approved' | 'flagged' | 'hidden';
  adminReply?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    artistId: { type: Schema.Types.ObjectId, ref: 'Artist' },
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service' },
    sareeId: { type: Schema.Types.ObjectId, ref: 'Saree' },
    bookingId: { type: Schema.Types.ObjectId, ref: 'ServiceBooking' },
    rentalId: { type: Schema.Types.ObjectId, ref: 'SareeRental' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, maxlength: 1000 },
    isComplaint: { type: Boolean, default: false },
    adminStatus: {
      type: String,
      enum: ['approved', 'flagged', 'hidden'],
      default: 'approved',
    },
    adminReply: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'Reviews',
  }
);

ReviewSchema.index({ artistId: 1, adminStatus: 1, createdAt: -1 });
ReviewSchema.index({ sareeId: 1, adminStatus: 1, createdAt: -1 });
ReviewSchema.index({ customerId: 1 });

export const Review = mongoose.model<IReview>('Review', ReviewSchema);
