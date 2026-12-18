import mongoose, { Document, Schema } from 'mongoose';

export type UserRole = 'customer' | 'artist' | 'admin';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  phone: string;
  role: UserRole;
  profileImage?: string;
  profileImagePublicId?: string;
  address?: string;
  city?: string;
  pushTokens: string[];
  isActive: boolean;
  notificationsEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ['customer', 'artist', 'admin'],
      default: 'customer',
      required: true,
    },
    profileImage: { type: String, default: '' },
    profileImagePublicId: { type: String, default: '' },
    address: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    pushTokens: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    notificationsEnabled: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'Users',
  }
);

UserSchema.index({ role: 1, isActive: 1 });

export const User = mongoose.model<IUser>('User', UserSchema);
