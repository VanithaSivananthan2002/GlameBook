import { NextFunction, Request, Response } from 'express';
import { User, UserRole } from '../models/User';
import { ApiError } from '../utils/apiError';
import { verifyToken } from '../utils/jwt';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    role: UserRole;
    email: string;
    name: string;
  };
}

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. Missing Bearer token.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is empty.');
    }

    const payload = verifyToken(token);
    const user = await User.findById(payload.userId).select('name email role isActive');
    if (!user) {
      throw new ApiError(401, 'User account not found.');
    }
    if (!user.isActive) {
      throw new ApiError(403, 'Account is deactivated. Please contact support.');
    }

    req.user = {
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
      name: user.name,
    };

    next();
  } catch (err) {
    if (err instanceof ApiError) {
      next(err);
      return;
    }
    next(new ApiError(401, 'Invalid or expired authentication token.'));
  }
}

export function authorizeRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication required.'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ApiError(403, `Access denied. Required role: ${roles.join(' or ')}.`));
      return;
    }
    next();
  };
}

export async function optionalAuthenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  try {
    const token = authHeader.slice(7).trim();
    const payload = verifyToken(token);
    const user = await User.findById(payload.userId).select('name email role isActive');
    if (user && user.isActive) {
      req.user = {
        userId: user._id.toString(),
        role: user.role,
        email: user.email,
        name: user.name,
      };
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
}
