import cron from 'node-cron';
import { Artist } from '../models/Artist';
import { SareeRental } from '../models/SareeRental';
import { ServiceBooking } from '../models/ServiceBooking';
import { notifyAdmins, sendNotification } from './notificationService';

export async function runScheduledReminders(): Promise<{
  bookingReminders: number;
  returnReminders: number;
  overdueAlerts: number;
}> {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  let bookingReminders = 0;
  let returnReminders = 0;
  let overdueAlerts = 0;

  // 1. Upcoming appointment reminders (today or tomorrow)
  const upcomingBookings = await ServiceBooking.find({
    bookingDate: { $in: [todayStr, tomorrowStr] },
    status: { $in: ['Accepted', 'Confirmed'] },
    reminderSent: false,
  });

  for (const booking of upcomingBookings) {
    await sendNotification({
      recipientId: booking.customerId,
      recipientRole: 'customer',
      title: 'Upcoming Beauty Appointment',
      body: `Reminder: Your booking ${booking.bookingCode} is scheduled on ${booking.bookingDate} at ${booking.startTime}.`,
      type: 'appointment_reminder',
      referenceType: 'booking',
      referenceId: booking._id,
    });

    if (booking.artistId) {
      const artist = await Artist.findById(booking.artistId).select('userId');
      if (artist) {
        await sendNotification({
          recipientId: artist.userId,
          recipientRole: 'artist',
          title: 'Upcoming Appointment Reminder',
          body: `Reminder: Appointment ${booking.bookingCode} with ${booking.customerName} on ${booking.bookingDate} at ${booking.startTime}.`,
          type: 'appointment_reminder',
          referenceType: 'booking',
          referenceId: booking._id,
        });
      }
    }

    booking.reminderSent = true;
    await booking.save();
    bookingReminders += 1;
  }

  // 2. Saree return reminders (due today or tomorrow)
  const dueRentals = await SareeRental.find({
    returnDate: { $in: [todayStr, tomorrowStr] },
    status: { $in: ['Confirmed', 'Collected'] },
    reminderSent: false,
  });

  for (const rental of dueRentals) {
    await sendNotification({
      recipientId: rental.customerId,
      recipientRole: 'customer',
      title: 'Saree Return Reminder',
      body: `Reminder: Your saree rental ${rental.rentalCode} is due for return on ${rental.returnDate}.`,
      type: 'saree_return_reminder',
      referenceType: 'rental',
      referenceId: rental._id,
    });
    rental.reminderSent = true;
    await rental.save();
    returnReminders += 1;
  }

  // 3. Overdue saree returns (returnDate < todayStr and still Collected)
  const overdueRentals = await SareeRental.find({
    returnDate: { $lt: todayStr },
    status: 'Collected',
    overdueNotified: false,
  });

  for (const rental of overdueRentals) {
    await sendNotification({
      recipientId: rental.customerId,
      recipientRole: 'customer',
      title: 'Overdue Saree Return',
      body: `Your saree rental ${rental.rentalCode} was due on ${rental.returnDate}. Please return it promptly to avoid late fees.`,
      type: 'saree_return_overdue',
      referenceType: 'rental',
      referenceId: rental._id,
    });
    await notifyAdmins({
      title: 'Return Overdue Alert',
      body: `Saree rental ${rental.rentalCode} is overdue (due date: ${rental.returnDate}).`,
      type: 'return_overdue',
      referenceType: 'rental',
      referenceId: rental._id,
    });
    rental.overdueNotified = true;
    await rental.save();
    overdueAlerts += 1;
  }

  return { bookingReminders, returnReminders, overdueAlerts };
}

export function startReminderScheduler(): cron.ScheduledTask {
  // Run every hour at minute 0
  return cron.schedule('0 * * * *', () => {
    runScheduledReminders().catch((err) => {
      console.error('Scheduled reminder job error:', err);
    });
  });
}
