import mongoose, { Document, Schema } from 'mongoose';

export type ServiceCategory =
  | 'Saree Draping'
  | 'Saree Pleating'
  | 'Saree Ironing'
  | 'Mehndi'
  | 'Simple Makeup'
  | 'Bridal Makeup';

export type ServiceLocationType = 'studio' | 'home_visit';

export interface IService extends Document {
  name: string;
  category: ServiceCategory;
  description: string;
  imageUrl: string;
  imagePublicId?: string;
  basePrice: number;
  durationMinutes: number;
  locationOptions: ServiceLocationType[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSchema = new Schema<IService>(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'Saree Draping',
        'Saree Pleating',
        'Saree Ironing',
        'Mehndi',
        'Simple Makeup',
        'Bridal Makeup',
      ],
      required: true,
    },
    description: { type: String, required: true, maxlength: 1200 },
    imageUrl: { type: String, required: true },
    imagePublicId: { type: String, default: '' },
    basePrice: { type: Number, required: true, min: 0 },
    durationMinutes: { type: Number, required: true, min: 15 },
    locationOptions: {
      type: [String],
      enum: ['studio', 'home_visit'],
      default: ['studio', 'home_visit'],
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'Services',
  }
);

ServiceSchema.index({ category: 1, isActive: 1 });

export const Service = mongoose.model<IService>('Service', ServiceSchema);
