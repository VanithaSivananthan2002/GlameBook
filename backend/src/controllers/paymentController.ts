import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { env } from '../config/env';
import { AuthenticatedRequest } from '../middleware/auth';
import { Payment } from '../models/Payment';
import { SareeRental } from '../models/SareeRental';
import { ServiceBooking } from '../models/ServiceBooking';
import { User } from '../models/User';
import { notifyAdmins, sendNotification } from '../services/notificationService';
import {
  buildPayHereCheckoutPayload,
  verifyPayHereNotifySignature,
} from '../services/payhereService';
import { ApiError } from '../utils/apiError';
import { generateCode } from '../utils/codeGenerator';

async function applyVerifiedPaymentToTargets(paymentId: Types.ObjectId): Promise<void> {
  const payment = await Payment.findById(paymentId);
  if (!payment || payment.status !== 'verified') return;

  if (payment.bookingId) {
    const booking = await ServiceBooking.findById(payment.bookingId);
    if (booking) {
      booking.paidAmount += payment.amount;
      booking.paymentStatus =
        booking.paidAmount >= booking.totalAmount ? 'paid' : 'advance_paid';
      if (booking.status === 'Accepted') {
        booking.status = 'Confirmed';
        booking.statusHistory.push({
          status: 'Confirmed',
          changedAt: new Date(),
          note: `Booking confirmed upon payment ${payment.paymentCode}`,
        });
      }
      await booking.save();

      await sendNotification({
        recipientId: booking.customerId,
        recipientRole: 'customer',
        title: 'Payment Confirmed',
        body: `Payment ${payment.paymentCode} (LKR ${payment.amount.toLocaleString()}) confirmed for booking ${booking.bookingCode}.`,
        type: 'payment_confirmed',
        referenceType: 'booking',
        referenceId: booking._id,
      });
    }
  }

  if (payment.rentalId) {
    const rental = await SareeRental.findById(payment.rentalId);
    if (rental) {
      rental.paidAmount += payment.amount;
      if (payment.breakdown.securityDeposit > 0 || rental.paidAmount >= rental.securityDeposit) {
        rental.depositStatus = 'held';
      }
      if (rental.status === 'Pending') {
        rental.status = 'Confirmed';
      }
      await rental.save();

      await sendNotification({
        recipientId: rental.customerId,
        recipientRole: 'customer',
        title: 'Saree Rental Confirmed',
        body: `Payment ${payment.paymentCode} (LKR ${payment.amount.toLocaleString()}) verified. Your saree rental ${rental.rentalCode} is confirmed.`,
        type: 'saree_rental_confirmed',
        referenceType: 'rental',
        referenceId: rental._id,
      });
    }
  }
}

export async function getPaymentSummary(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { bookingId, rentalId } = req.query;
    if (!bookingId && !rentalId) {
      throw new ApiError(400, 'Provide bookingId or rentalId.');
    }

    let serviceCharges = 0;
    let sareeRentalCharges = 0;
    let securityDeposit = 0;
    let additionalCharges = 0;
    let paidAmount = 0;
    let advanceSuggested = 0;

    if (bookingId && typeof bookingId === 'string') {
      const booking = await ServiceBooking.findById(bookingId);
      if (!booking) throw new ApiError(404, 'Booking not found.');
      if (req.user!.role === 'customer' && booking.customerId.toString() !== req.user!.userId) {
        throw new ApiError(403, 'Unauthorized access to booking payment summary.');
      }
      serviceCharges = booking.totalAmount;
      paidAmount += booking.paidAmount;
      advanceSuggested += booking.advanceAmount;
    }

    if (rentalId && typeof rentalId === 'string') {
      const rental = await SareeRental.findById(rentalId);
      if (!rental) throw new ApiError(404, 'Rental not found.');
      if (req.user!.role === 'customer' && rental.customerId.toString() !== req.user!.userId) {
        throw new ApiError(403, 'Unauthorized access to rental payment summary.');
      }
      sareeRentalCharges = rental.rentalTotal;
      securityDeposit = rental.securityDeposit;
      additionalCharges = rental.additionalCharges;
      paidAmount += rental.paidAmount;
      advanceSuggested += Math.round(rental.rentalTotal * 0.5) + rental.securityDeposit;
    }

    const totalAmount = serviceCharges + sareeRentalCharges + securityDeposit + additionalCharges;
    const balanceDue = Math.max(0, totalAmount - paidAmount);

    res.json({
      success: true,
      data: {
        currency: 'LKR',
        breakdown: {
          serviceCharges,
          sareeRentalCharges,
          securityDeposit,
          additionalCharges,
        },
        totalAmount,
        paidAmount,
        balanceDue,
        suggestedAdvanceAmount: Math.min(balanceDue, Math.max(0, advanceSuggested - paidAmount)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function initiatePayment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      bookingId,
      rentalId,
      paymentMethod,
      paymentType,
      amount,
      bankTransferReference,
      notes,
    } = req.body;

    if (!bookingId && !rentalId) {
      throw new ApiError(400, 'Either bookingId or rentalId must be provided.');
    }

    let serviceCharges = 0;
    let sareeRentalCharges = 0;
    let securityDeposit = 0;
    let additionalCharges = 0;
    let itemLabel = 'GlamBook Order';

    if (bookingId) {
      const booking = await ServiceBooking.findById(bookingId);
      if (!booking) throw new ApiError(404, 'Booking not found.');
      if (booking.customerId.toString() !== req.user!.userId && req.user!.role !== 'admin') {
        throw new ApiError(403, 'Not authorized to pay for this booking.');
      }
      serviceCharges = booking.totalAmount;
      itemLabel = `Booking ${booking.bookingCode}`;
    }

    if (rentalId) {
      const rental = await SareeRental.findById(rentalId);
      if (!rental) throw new ApiError(404, 'Rental not found.');
      if (rental.customerId.toString() !== req.user!.userId && req.user!.role !== 'admin') {
        throw new ApiError(403, 'Not authorized to pay for this rental.');
      }
      sareeRentalCharges = rental.rentalTotal;
      securityDeposit = rental.securityDeposit;
      additionalCharges = rental.additionalCharges;
      itemLabel = bookingId ? `${itemLabel} & ${rental.rentalCode}` : `Rental ${rental.rentalCode}`;
    }

    const paymentCode = generateCode('PAY');
    const payhereOrderId = paymentMethod === 'payhere' ? generateCode('PH') : '';

    const payment = await Payment.create({
      paymentCode,
      customerId: req.user!.userId,
      bookingId: bookingId || undefined,
      rentalId: rentalId || undefined,
      paymentMethod,
      paymentType,
      breakdown: {
        serviceCharges,
        sareeRentalCharges,
        securityDeposit,
        additionalCharges,
        refundAmount: 0,
      },
      amount,
      currency: 'LKR',
      status: 'pending',
      payhereOrderId,
      bankTransferReference: bankTransferReference || '',
      notes: notes || '',
    });

    await notifyAdmins({
      title: 'New Payment Submitted',
      body: `${paymentMethod.toUpperCase()} payment ${payment.paymentCode} for LKR ${amount.toLocaleString()} (${itemLabel}).`,
      type: 'admin_payment_notification',
      referenceType: 'payment',
      referenceId: payment._id,
    });

    let payherePayload = null;
    if (paymentMethod === 'payhere') {
      const user = await User.findById(req.user!.userId);
      const nameParts = (user?.name || 'GlamBook Customer').split(' ');
      payherePayload = buildPayHereCheckoutPayload({
        orderId: payhereOrderId,
        items: itemLabel,
        amount,
        firstName: nameParts[0] || 'Customer',
        lastName: nameParts.slice(1).join(' ') || 'User',
        email: user?.email || 'customer@glambook.lk',
        phone: user?.phone || '0770000000',
        address: user?.address || 'Colombo',
        city: user?.city || 'Colombo',
      });
    }

    res.status(201).json({
      success: true,
      message:
        paymentMethod === 'payhere'
          ? 'PayHere checkout initialized.'
          : 'Payment recorded and awaiting verification.',
      data: {
        payment,
        payherePayload,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function payhereNotifyWebhook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      merchant_id,
      order_id,
      payment_id,
      payhere_amount,
      payhere_currency,
      status_code,
      md5sig,
    } = req.body;

    const isValid = verifyPayHereNotifySignature({
      merchant_id,
      order_id,
      payhere_amount,
      payhere_currency,
      status_code,
      md5sig,
    });

    if (!isValid) {
      throw new ApiError(400, 'Invalid PayHere payment signature.');
    }

    const payment = await Payment.findOne({ payhereOrderId: order_id });
    if (!payment) {
      throw new ApiError(404, 'Payment record not found for PayHere order.');
    }

    payment.payherePaymentId = payment_id || '';
    payment.payhereStatusCode = String(status_code);

    if (String(status_code) === '2') {
      payment.status = 'verified';
      payment.verifiedAt = new Date();
      await payment.save();
      await applyVerifiedPaymentToTargets(payment._id as Types.ObjectId);
    } else if (['-1', '-2', '-3'].includes(String(status_code))) {
      payment.status = 'failed';
      await payment.save();
    } else {
      await payment.save();
    }

    res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
}

export async function confirmPayHereSandbox(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!env.payhere.sandbox && env.nodeEnv === 'production') {
      throw new ApiError(403, 'Sandbox confirmation is disabled in production.');
    }

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      throw new ApiError(404, 'Payment not found.');
    }
    if (payment.customerId.toString() !== req.user!.userId && req.user!.role !== 'admin') {
      throw new ApiError(403, 'Not authorized.');
    }
    if (payment.paymentMethod !== 'payhere') {
      throw new ApiError(400, 'Only PayHere payments can be confirmed via this endpoint.');
    }

    if (payment.status !== 'verified') {
      payment.status = 'verified';
      payment.payhereStatusCode = '2';
      payment.payherePaymentId = payment.payherePaymentId || generateCode('PHPAY');
      payment.verifiedAt = new Date();
      await payment.save();
      await applyVerifiedPaymentToTargets(payment._id as Types.ObjectId);
    }

    res.json({
      success: true,
      message: 'PayHere sandbox payment verified.',
      data: payment,
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyOrRefundPayment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status, refundAmount, notes } = req.body as {
      status: 'verified' | 'failed' | 'refunded';
      refundAmount?: number;
      notes?: string;
    };

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      throw new ApiError(404, 'Payment not found.');
    }

    payment.status = status;
    payment.verifiedBy = new Types.ObjectId(req.user!.userId);
    payment.verifiedAt = new Date();
    if (notes) payment.notes = notes;
    if (status === 'refunded' && typeof refundAmount === 'number') {
      payment.breakdown.refundAmount = refundAmount;
    }
    await payment.save();

    if (status === 'verified') {
      await applyVerifiedPaymentToTargets(payment._id as Types.ObjectId);
    } else if (status === 'refunded') {
      await sendNotification({
        recipientId: payment.customerId,
        recipientRole: 'customer',
        title: 'Refund Processed',
        body: `Refund for payment ${payment.paymentCode} (LKR ${(refundAmount ?? payment.amount).toLocaleString()}) has been processed.`,
        type: 'payment_refunded',
        referenceType: 'payment',
        referenceId: payment._id,
      });
    }

    res.json({
      success: true,
      message: `Payment marked as ${status}.`,
      data: payment,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyPayments(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const payments = await Payment.find({ customerId: req.user!.userId })
      .populate('bookingId', 'bookingCode bookingDate status')
      .populate('rentalId', 'rentalCode startDate returnDate status')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
}
