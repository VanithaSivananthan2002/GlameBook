import Expo, { ExpoPushMessage } from 'expo-server-sdk';
import { Types } from 'mongoose';
import { env } from '../config/env';
import { Notification } from '../models/Notification';
import { User, UserRole } from '../models/User';

const expo = new Expo(
  env.expoAccessToken ? { accessToken: env.expoAccessToken } : undefined
);

export interface CreateNotificationInput {
  recipientId: string | Types.ObjectId;
  recipientRole: UserRole;
  title: string;
  body: string;
  type: string;
  referenceType?: 'booking' | 'rental' | 'payment' | 'artist' | 'review' | 'system';
  referenceId?: string | Types.ObjectId;
  data?: Record<string, unknown>;
}

export async function sendNotification(input: CreateNotificationInput): Promise<void> {
  try {
    const user = await User.findById(input.recipientId).select('pushTokens notificationsEnabled');
    let pushDelivered = false;

    if (user && user.notificationsEnabled && user.pushTokens.length > 0) {
      const messages: ExpoPushMessage[] = [];
      for (const token of user.pushTokens) {
        if (Expo.isExpoPushToken(token)) {
          messages.push({
            to: token,
            sound: 'default',
            title: input.title,
            body: input.body,
            data: {
              type: input.type,
              referenceType: input.referenceType,
              referenceId: input.referenceId ? String(input.referenceId) : undefined,
              ...(input.data || {}),
            },
          });
        }
      }

      if (messages.length > 0) {
        const chunks = expo.chunkPushNotifications(messages);
        for (const chunk of chunks) {
          try {
            await expo.sendPushNotificationsAsync(chunk);
            pushDelivered = true;
          } catch {
            // Keep DB notification even if Expo push service is unreachable in dev
          }
        }
      }
    }

    await Notification.create({
      recipientId: input.recipientId,
      recipientRole: input.recipientRole,
      title: input.title,
      body: input.body,
      type: input.type,
      referenceType: input.referenceType || 'system',
      referenceId: input.referenceId,
      isRead: false,
      pushDelivered,
      data: input.data || {},
    });
  } catch (err) {
    console.error('Notification error:', err);
  }
}

export async function notifyAdmins(
  payload: Omit<CreateNotificationInput, 'recipientId' | 'recipientRole'>
): Promise<void> {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      sendNotification({
        ...payload,
        recipientId: admin._id,
        recipientRole: 'admin',
      })
    )
  );
}
