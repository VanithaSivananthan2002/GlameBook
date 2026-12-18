import mongoose, { Document, Schema, Types } from 'mongoose';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface IArtistServiceOffered {
  serviceId: Types.ObjectId;
  customPrice: number;
  durationMinutes: number;
  studioAvailable: boolean;
  homeVisitAvailable: boolean;
}

export interface IPortfolioImage {
  url: string;
  publicId?: string;
  caption?: string;
  category?: string;
}

export interface IWorkingHour {
  day: number; // 0 (Sunday) - 6 (Saturday)
  isWorking: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
}

export interface IArtist extends Document {
  userId: Types.ObjectId;
  displayName: string;
  bio: string;
  experienceYears: number;
  specialties: string[];
  servicesOffered: IArtistServiceOffered[];
  portfolioImages: IPortfolioImage[];
  studioAddress: string;
  city: string;
  workingHours: IWorkingHour[];
  blockedDates: string[]; // YYYY-MM-DD
  approvalStatus: ApprovalStatus;
  rejectionReason?: string;
  ratingAverage: number;
  reviewCount: number;
  totalCompletedBookings: number;
  totalEarnings: number;
  createdAt: Date;
  updatedAt: Date;
}

const DEFAULT_WORKING_HOURS: IWorkingHour[] = [
  { day: 0, isWorking: true, startTime: '08:00', endTime: '18:00' },
  { day: 1, isWorking: true, startTime: '09:00', endTime: '19:00' },
  { day: 2, isWorking: true, startTime: '09:00', endTime: '19:00' },
  { day: 3, isWorking: true, startTime: '09:00', endTime: '19:00' },
  { day: 4, isWorking: true, startTime: '09:00', endTime: '19:00' },
  { day: 5, isWorking: true, startTime: '08:00', endTime: '20:00' },
  { day: 6, isWorking: true, startTime: '07:00', endTime: '20:00' },
];

const ArtistSchema = new Schema<IArtist>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    displayName: { type: String, required: true, trim: true },
    bio: { type: String, default: '', maxlength: 1000 },
    experienceYears: { type: Number, default: 1, min: 0, max: 60 },
    specialties: { type: [String], default: [] },
    servicesOffered: [
      {
        serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
        customPrice: { type: Number, required: true, min: 0 },
        durationMinutes: { type: Number, required: true, min: 15 },
        studioAvailable: { type: Boolean, default: true },
        homeVisitAvailable: { type: Boolean, default: true },
      },
    ],
    portfolioImages: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
        caption: { type: String, default: '' },
        category: { type: String, default: '' },
      },
    ],
    studioAddress: { type: String, default: '' },
    city: { type: String, default: 'Colombo' },
    workingHours: {
      type: [
        {
          day: { type: Number, required: true, min: 0, max: 6 },
          isWorking: { type: Boolean, default: true },
          startTime: { type: String, required: true },
          endTime: { type: String, required: true },
        },
      ],
      default: DEFAULT_WORKING_HOURS,
    },
    blockedDates: { type: [String], default: [] },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    rejectionReason: { type: String, default: '' },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    totalCompletedBookings: { type: Number, default: 0, min: 0 },
    totalEarnings: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    collection: 'Artists',
  }
);

ArtistSchema.index({ approvalStatus: 1, city: 1 });
ArtistSchema.index({ 'servicesOffered.serviceId': 1, approvalStatus: 1 });
ArtistSchema.index({ ratingAverage: -1 });

export const Artist = mongoose.model<IArtist>('Artist', ArtistSchema);
