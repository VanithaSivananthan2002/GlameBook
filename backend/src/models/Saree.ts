import mongoose, { Document, Schema } from 'mongoose';

export type SareeCategory =
  | 'Bridal Sarees'
  | 'Kanchipuram Sarees'
  | 'Silk Sarees'
  | 'Traditional Sarees'
  | 'Party Wear Sarees'
  | 'Reception Sarees';

export type SareeStatus = 'available' | 'rented' | 'maintenance' | 'unavailable';

export interface ISaree extends Document {
  sareeCode: string;
  name: string;
  category: SareeCategory;
  description: string;
  images: Array<{ url: string; publicId?: string }>;
  colour: string;
  material: string;
  design?: string;
  sizeOrLength: string;
  rentalPricePerDay: number;
  securityDeposit: number;
  status: SareeStatus;
  rentalTerms: string;
  ratingAverage: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const SareeSchema = new Schema<ISaree>(
  {
    sareeCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'Bridal Sarees',
        'Kanchipuram Sarees',
        'Silk Sarees',
        'Traditional Sarees',
        'Party Wear Sarees',
        'Reception Sarees',
      ],
      required: true,
    },
    description: { type: String, required: true, maxlength: 1500 },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
      },
    ],
    colour: { type: String, required: true, trim: true },
    material: { type: String, required: true, trim: true },
    design: { type: String, default: '', trim: true },
    sizeOrLength: { type: String, required: true, default: '6.2 meters (with blouse piece)' },
    rentalPricePerDay: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['available', 'rented', 'maintenance', 'unavailable'],
      default: 'available',
    },
    rentalTerms: {
      type: String,
      default: 'Dry clean handled by GlamBook. Handle zari and embroidery with care. Late returns incur 25% daily fee.',
    },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    collection: 'Sarees',
  }
);

SareeSchema.index({ category: 1, colour: 1, status: 1, rentalPricePerDay: 1 });
SareeSchema.index({ name: 'text', description: 'text', colour: 'text', material: 'text', design: 'text' });

export const Saree = mongoose.model<ISaree>('Saree', SareeSchema);
