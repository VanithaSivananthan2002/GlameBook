import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { Artist } from '../models/Artist';
import { User } from '../models/User';
import { notifyAdmins } from '../services/notificationService';
import { ApiError } from '../utils/apiError';
import { signToken } from '../utils/jwt';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      name,
      email,
      password,
      phone,
      role,
      address,
      city,
      bio,
      experienceYears,
      studioAddress,
      specialties,
    } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      passwordHash,
      phone,
      role: role === 'artist' ? 'artist' : 'customer',
      address: address || '',
      city: city || 'Colombo',
    });

    let artistProfile = null;
    if (user.role === 'artist') {
      artistProfile = await Artist.create({
        userId: user._id,
        displayName: user.name,
        bio: bio || '',
        experienceYears: experienceYears ?? 1,
        studioAddress: studioAddress || address || '',
        city: city || 'Colombo',
        specialties: specialties || [],
        approvalStatus: 'pending',
      });

      await notifyAdmins({
        title: 'New Beauty Artist Registration',
        body: `${user.name} (${user.email}) registered as a beauty artist and is awaiting approval.`,
        type: 'new_artist_registration',
        referenceType: 'artist',
        referenceId: artistProfile._id,
      });
    }

    const token = signToken({
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
    });

    res.status(201).json({
      success: true,
      message:
        user.role === 'artist'
          ? 'Artist registered successfully. Your profile is pending admin approval.'
          : 'Customer registered successfully.',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          profileImage: user.profileImage,
          address: user.address,
          city: user.city,
          notificationsEnabled: user.notificationsEnabled,
        },
        artistProfile,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user) {
      throw new ApiError(401, 'Invalid email or password.');
    }
    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated.');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    let artistProfile = null;
    if (user.role === 'artist') {
      artistProfile = await Artist.findOne({ userId: user._id }).populate(
        'servicesOffered.serviceId',
        'name category basePrice durationMinutes'
      );
    }

    const token = signToken({
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
    });

    res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          profileImage: user.profileImage,
          address: user.address,
          city: user.city,
          notificationsEnabled: user.notificationsEnabled,
        },
        artistProfile,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await User.findById(req.user!.userId);
    if (!user) {
      throw new ApiError(404, 'User not found.');
    }

    let artistProfile = null;
    if (user.role === 'artist') {
      artistProfile = await Artist.findOne({ userId: user._id }).populate(
        'servicesOffered.serviceId',
        'name category basePrice durationMinutes imageUrl'
      );
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          profileImage: user.profileImage,
          address: user.address,
          city: user.city,
          notificationsEnabled: user.notificationsEnabled,
        },
        artistProfile,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await User.findByIdAndUpdate(
      req.user!.userId,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!user) {
      throw new ApiError(404, 'User not found.');
    }

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage,
        address: user.address,
        city: user.city,
        notificationsEnabled: user.notificationsEnabled,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function registerPushToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token } = req.body;
    await User.findByIdAndUpdate(req.user!.userId, {
      $addToSet: { pushTokens: token },
    });

    res.json({
      success: true,
      message: 'Push token registered.',
    });
  } catch (err) {
    next(err);
  }
}
