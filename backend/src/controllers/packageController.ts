import { NextFunction, Request, Response } from 'express';
import { BridalPackage } from '../models/BridalPackage';
import { Service } from '../models/Service';
import { ApiError } from '../utils/apiError';

export async function listPackages(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const activeOnly = req.query.activeOnly !== 'false';
    const filter = activeOnly ? { isActive: true } : {};

    const packages = await BridalPackage.find(filter)
      .populate('includedServiceIds', 'name category basePrice durationMinutes imageUrl')
      .populate('customizableAddOnServiceIds', 'name category basePrice durationMinutes imageUrl')
      .sort({ tierNumber: 1 });

    res.json({ success: true, data: packages });
  } catch (err) {
    next(err);
  }
}

export async function getPackageById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const pkg = await BridalPackage.findById(req.params.id)
      .populate('includedServiceIds', 'name category basePrice durationMinutes imageUrl')
      .populate('customizableAddOnServiceIds', 'name category basePrice durationMinutes imageUrl');

    if (!pkg) {
      throw new ApiError(404, 'Bridal package not found.');
    }

    res.json({ success: true, data: pkg });
  } catch (err) {
    next(err);
  }
}

export async function calculatePackageQuote(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { addOnServiceIds = [] } = req.body as { addOnServiceIds?: string[] };
    const pkg = await BridalPackage.findById(req.params.id).populate(
      'includedServiceIds',
      'name basePrice durationMinutes'
    );
    if (!pkg) {
      throw new ApiError(404, 'Bridal package not found.');
    }

    const addOns =
      addOnServiceIds.length > 0
        ? await Service.find({ _id: { $in: addOnServiceIds }, isActive: true })
        : [];

    const addOnTotal = addOns.reduce((sum, s) => sum + s.basePrice, 0);
    const packageNet = Math.max(0, pkg.basePrice - pkg.discountAmount);
    const finalTotal = packageNet + addOnTotal;

    res.json({
      success: true,
      data: {
        packageBasePrice: pkg.basePrice,
        discountAmount: pkg.discountAmount,
        packageNet,
        addOnTotal,
        finalTotal,
        addOns,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createPackage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const pkg = await BridalPackage.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Bridal package created.',
      data: pkg,
    });
  } catch (err) {
    next(err);
  }
}

export async function updatePackage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const pkg = await BridalPackage.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!pkg) {
      throw new ApiError(404, 'Bridal package not found.');
    }
    res.json({
      success: true,
      message: 'Bridal package updated.',
      data: pkg,
    });
  } catch (err) {
    next(err);
  }
}

export async function deletePackage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const pkg = await BridalPackage.findByIdAndDelete(req.params.id);
    if (!pkg) {
      throw new ApiError(404, 'Bridal package not found.');
    }
    res.json({
      success: true,
      message: 'Bridal package deleted.',
    });
  } catch (err) {
    next(err);
  }
}
