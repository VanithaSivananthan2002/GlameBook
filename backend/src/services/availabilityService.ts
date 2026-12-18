import { Types } from 'mongoose';
import { Artist, IArtist } from '../models/Artist';
import { Saree } from '../models/Saree';
import { SareeRental } from '../models/SareeRental';
import { ServiceBooking } from '../models/ServiceBooking';
import {
  doDateRangesOverlap,
  doTimeRangesOverlap,
  getDayOfWeekFromDateString,
  timeToMinutes,
} from '../utils/dateTime';

export interface ArtistAvailabilityQuery {
  serviceId: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  locationType: 'studio' | 'home_visit';
  specificArtistId?: string;
}

export async function isArtistAvailableForSlot(
  artist: IArtist,
  query: ArtistAvailabilityQuery
): Promise<{ available: boolean; reason?: string }> {
  if (artist.approvalStatus !== 'approved') {
    return { available: false, reason: 'Artist is not approved yet.' };
  }

  const serviceEntry = artist.servicesOffered.find(
    (s) => s.serviceId.toString() === query.serviceId
  );
  if (!serviceEntry) {
    return { available: false, reason: 'Artist does not offer this service.' };
  }

  if (query.locationType === 'studio' && !serviceEntry.studioAvailable) {
    return { available: false, reason: 'Artist does not offer studio visits for this service.' };
  }
  if (query.locationType === 'home_visit' && !serviceEntry.homeVisitAvailable) {
    return { available: false, reason: 'Artist does not offer home visits for this service.' };
  }

  if (artist.blockedDates.includes(query.bookingDate)) {
    return { available: false, reason: 'Artist is unavailable on the selected date.' };
  }

  const dayOfWeek = getDayOfWeekFromDateString(query.bookingDate);
  const workingHour = artist.workingHours.find((wh) => wh.day === dayOfWeek);
  if (!workingHour || !workingHour.isWorking) {
    return { available: false, reason: 'Artist does not work on this day of the week.' };
  }

  const reqStart = timeToMinutes(query.startTime);
  const reqEnd = timeToMinutes(query.endTime);
  const whStart = timeToMinutes(workingHour.startTime);
  const whEnd = timeToMinutes(workingHour.endTime);

  if (reqStart < whStart || reqEnd > whEnd) {
    return {
      available: false,
      reason: `Selected time is outside artist working hours (${workingHour.startTime} - ${workingHour.endTime}).`,
    };
  }

  const existingBookings = await ServiceBooking.find({
    artistId: artist._id,
    bookingDate: query.bookingDate,
    status: { $in: ['Accepted', 'Confirmed', 'In Progress'] },
  }).select('startTime endTime');

  for (const existing of existingBookings) {
    if (doTimeRangesOverlap(query.startTime, query.endTime, existing.startTime, existing.endTime)) {
      return {
        available: false,
        reason: `Artist already has an appointment from ${existing.startTime} to ${existing.endTime}.`,
      };
    }
  }

  return { available: true };
}

export async function findMatchingAvailableArtists(
  query: ArtistAvailabilityQuery
): Promise<IArtist[]> {
  const filter: Record<string, unknown> = {
    approvalStatus: 'approved',
    'servicesOffered.serviceId': new Types.ObjectId(query.serviceId),
  };

  if (query.specificArtistId) {
    filter._id = new Types.ObjectId(query.specificArtistId);
  }

  const candidates = await Artist.find(filter).populate('userId', 'name email phone profileImage isActive');
  const availableArtists: IArtist[] = [];

  for (const artist of candidates) {
    const check = await isArtistAvailableForSlot(artist, query);
    if (check.available) {
      availableArtists.push(artist);
    }
  }

  return availableArtists;
}

export async function checkSareeAvailability(
  sareeId: string,
  startDate: string,
  returnDate: string,
  excludeRentalId?: string
): Promise<{ available: boolean; reason?: string }> {
  const saree = await Saree.findById(sareeId);
  if (!saree) {
    return { available: false, reason: 'Saree not found.' };
  }
  if (saree.status === 'maintenance' || saree.status === 'unavailable') {
    return { available: false, reason: `Saree is currently marked as ${saree.status}.` };
  }

  const query: Record<string, unknown> = {
    sareeId: new Types.ObjectId(sareeId),
    status: { $in: ['Pending', 'Confirmed', 'Collected'] },
  };
  if (excludeRentalId) {
    query._id = { $ne: new Types.ObjectId(excludeRentalId) };
  }

  const activeRentals = await SareeRental.find(query).select('startDate returnDate rentalCode');
  for (const rental of activeRentals) {
    if (doDateRangesOverlap(startDate, returnDate, rental.startDate, rental.returnDate)) {
      return {
        available: false,
        reason: `Saree is already reserved from ${rental.startDate} to ${rental.returnDate}.`,
      };
    }
  }

  return { available: true };
}
