import mongoose, { Document, Schema, Types } from 'mongoose';
import { UserRole } from './User';

export interface INotification extends Document {
  recipientId: Types.ObjectId;
  recipientRole: UserRole;
  title: string;
  body: string;
  type: string;
  referenceType?: 'booking' | 'rental' | 'payment' | 'artist' | 'review' | 'system';
  referenceId?: Types.ObjectId;
  isRead: boolean;
  pushDelivered: boolean;
  data?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipientRole: { type: String, enum: ['customer', 'artist', 'admin'], required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    type: { type: String, required: true },
    referenceType: {
      type: String,
      enum: ['booking', 'rental', 'payment', 'artist', 'review', 'system'],
      default: 'system',
    },
    referenceId: { type: Schema.Types.ObjectId },
    isRead: { type: Boolean, default: false },
    pushDelivered: { type: Boolean, default: false },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    collection: 'Notifications',
  }
);

NotificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
