import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { Saree } from '../models/Saree';
import { SareeRental } from '../models/SareeRental';
import { checkSareeAvailability } from '../services/availabilityService';
import { notifyAdmins, sendNotification } from '../services/notificationService';
import { ApiError } from '../utils/apiError';
import { generateCode } from '../utils/codeGenerator';
import { calculateDaysInclusive, isTodayOrFuture } from '../utils/dateTime';

export async function createRental(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { sareeId, bridalPackageId, startDate, returnDate, deliveryAddress, notes } = req.body;

    if (!isTodayOrFuture(startDate)) {
      throw new ApiError(400, 'Start date must be today or a future date.');
    }
    if (startDate > returnDate) {
      throw new ApiError(400, 'Return date must be on or after the start date.');
    }

    const saree = await Saree.findById(sareeId);
    if (!saree) {
      throw new ApiError(404, 'Saree not found.');
    }

    const availability = await checkSareeAvailability(sareeId, startDate, returnDate);
    if (!availability.available) {
      throw new ApiError(409, availability.reason || 'Saree is not available for the selected dates.');
    }

    const durationDays = calculateDaysInclusive(startDate, returnDate);
    const rentalTotal = durationDays * saree.rentalPricePerDay;
    const securityDeposit = saree.securityDeposit;
    const totalPayable = rentalTotal + securityDeposit;

    const rental = await SareeRental.create({
      rentalCode: generateCode('REN'),
      customerId: req.user!.userId,
      sareeId: saree._id,
      bridalPackageId: bridalPackageId || undefined,
      startDate,
      returnDate,
      durationDays,
      dailyRate: saree.rentalPricePerDay,
      rentalTotal,
      securityDeposit,
      totalPayable,
      paidAmount: 0,
      depositStatus: 'pending',
      deliveryAddress: deliveryAddress || '',
      notes: notes || '',
      status: 'Pending',
    });

    await sendNotification({
      recipientId: req.user!.userId,
      recipientRole: 'customer',
      title: 'Saree Reservation Created',
      body: `Your reservation ${rental.rentalCode} for ${saree.name} (${startDate} to ${returnDate}) is pending payment confirmation.`,
      type: 'saree_rental_created',
      referenceType: 'rental',
      referenceId: rental._id,
    });

    await notifyAdmins({
      title: 'New Saree Rental Reservation',
      body: `${saree.name} reserved (${rental.rentalCode}) from ${startDate} to ${returnDate}.`,
      type: 'admin_new_rental',
      referenceType: 'rental',
      referenceId: rental._id,
    });

    const populated = await SareeRental.findById(rental._id).populate(
      'sareeId',
      'sareeCode name category images colour rentalPricePerDay securityDeposit'
    );

    res.status(201).json({
      success: true,
      message: 'Saree reserved successfully. Complete payment to confirm your rental.',
      data: populated,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyRentals(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rentals = await SareeRental.find({ customerId: req.user!.userId })
      .populate('sareeId', 'sareeCode name category images colour material rentalPricePerDay securityDeposit')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: rentals });
  } catch (err) {
    next(err);
  }
}

export async function getRentalById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rental = await SareeRental.findById(req.params.id)
      .populate('sareeId')
      .populate('customerId', 'name email phone address city');

    if (!rental) {
      throw new ApiError(404, 'Saree rental not found.');
    }

    if (req.user!.role === 'customer' && rental.customerId._id.toString() !== req.user!.userId) {
      throw new ApiError(403, 'You are not authorized to view this rental.');
    }

    res.json({ success: true, data: rental });
  } catch (err) {
    next(err);
  }
}

export async function cancelRental(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rental = await SareeRental.findById(req.params.id);
    if (!rental) {
      throw new ApiError(404, 'Saree rental not found.');
    }

    if (req.user!.role === 'customer' && rental.customerId.toString() !== req.user!.userId) {
      throw new ApiError(403, 'You can only cancel your own saree rentals.');
    }

    if (['Collected', 'Returned', 'Completed', 'Cancelled'].includes(rental.status)) {
      throw new ApiError(400, `Cannot cancel a rental that is already ${rental.status}.`);
    }

    rental.status = 'Cancelled';
    await rental.save();

    res.json({
      success: true,
      message: 'Saree rental cancelled.',
      data: rental,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateRentalLifecycle(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      status,
      returnCondition,
      damageNotes,
      lateFee,
      depositStatus,
      refundAmount,
    } = req.body;

    const rental = await SareeRental.findById(req.params.id);
    if (!rental) {
      throw new ApiError(404, 'Saree rental not found.');
    }

    if (status) {
      rental.status = status;
    }
    if (status === 'Collected') {
      rental.collectionDate = new Date();
      await Saree.findByIdAndUpdate(rental.sareeId, { status: 'rented' });
    }
    if (status === 'Returned' || status === 'Completed') {
      rental.actualReturnDate = rental.actualReturnDate || new Date();
      if (returnCondition) rental.returnCondition = returnCondition;
      if (damageNotes !== undefined) rental.damageNotes = damageNotes;
      if (typeof lateFee === 'number') {
        rental.lateFee = lateFee;
        rental.additionalCharges = lateFee;
      }

      // Restore saree status unless damaged -> maintenance
      const nextSareeStatus = returnCondition === 'damaged' ? 'maintenance' : 'available';
      await Saree.findByIdAndUpdate(rental.sareeId, { status: nextSareeStatus });
    }

    if (status === 'Completed') {
      // Admin must confirm returned condition before processing deposit refund
      if (!rental.returnCondition || rental.returnCondition === 'pending') {
        throw new ApiError(400, 'Please confirm the returned saree condition before processing deposit refund.');
      }
      if (depositStatus) {
        rental.depositStatus = depositStatus;
      } else {
        rental.depositStatus = rental.returnCondition === 'good' ? 'refunded' : 'partially_refunded';
      }
      if (typeof refundAmount === 'number') {
        rental.refundAmount = refundAmount;
      } else {
        rental.refundAmount = Math.max(0, rental.securityDeposit - (rental.lateFee || 0));
      }

      await sendNotification({
        recipientId: rental.customerId,
        recipientRole: 'customer',
        title: 'Security Deposit Refund Update',
        body: `Your saree rental ${rental.rentalCode} inspection is complete (${rental.returnCondition}). Deposit status: ${rental.depositStatus} (LKR ${rental.refundAmount.toLocaleString()}).`,
        type: 'deposit_refund_status',
        referenceType: 'rental',
        referenceId: rental._id,
      });
    } else if (status === 'Confirmed') {
      await sendNotification({
        recipientId: rental.customerId,
        recipientRole: 'customer',
        title: 'Saree Rental Confirmed',
        body: `Your saree rental ${rental.rentalCode} is confirmed for ${rental.startDate} to ${rental.returnDate}.`,
        type: 'saree_rental_confirmed',
        referenceType: 'rental',
        referenceId: rental._id,
      });
    }

    await rental.save();
    res.json({
      success: true,
      message: 'Saree rental updated successfully.',
      data: rental,
    });
  } catch (err) {
    next(err);
  }
}
