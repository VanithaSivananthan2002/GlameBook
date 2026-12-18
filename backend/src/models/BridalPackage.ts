import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IBridalPackage extends Document {
  name: string;
  tierNumber: number;
  description: string;
  imageUrl: string;
  includedServiceIds: Types.ObjectId[];
  includesSareeRental: boolean;
  allowedSareeCategories: string[];
  customizableAddOnServiceIds: Types.ObjectId[];
  basePrice: number;
  discountAmount: number;
  highlights: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BridalPackageSchema = new Schema<IBridalPackage>(
  {
    name: { type: String, required: true, trim: true },
    tierNumber: { type: Number, required: true, min: 1 },
    description: { type: String, required: true, maxlength: 1500 },
    imageUrl: { type: String, required: true },
    includedServiceIds: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
    includesSareeRental: { type: Boolean, default: false },
    allowedSareeCategories: { type: [String], default: [] },
    customizableAddOnServiceIds: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
    basePrice: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    highlights: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'BridalPackages',
  }
);

BridalPackageSchema.index({ tierNumber: 1, isActive: 1 });

export const BridalPackage = mongoose.model<IBridalPackage>('BridalPackage', BridalPackageSchema);
