import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload } from '../utils/jwt';
import { prisma, ALL_PERMISSIONS } from '../config/database';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies?.accessToken;

    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const decoded = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, isActive: true, permissions: true },
    });

    if (!user) {
      res.status(401).json({ error: 'User no longer exists' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Account disabled' });
      return;
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
      permissions: user.role === 'ADMIN' ? [...ALL_PERMISSIONS] : (user.permissions || []),
    };

    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const optionalAuth = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies?.accessToken;
    if (token) {
      const decoded = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, role: true, isActive: true, permissions: true },
      });
      if (user && user.isActive) {
        req.user = {
          userId: user.id,
          email: user.email,
          role: user.role,
          permissions: user.role === 'ADMIN' ? [...ALL_PERMISSIONS] : (user.permissions || []),
        };
      }
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
};

export const authorize = (...roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
};

// ADMIN always passes; EMPLOYEE passes only if assigned all required permissions
export const requirePermission = (...required: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (req.user.role === 'ADMIN') {
      next();
      return;
    }

    if (req.user.role === 'EMPLOYEE') {
      const userPerms = req.user.permissions || [];
      const hasAll = required.every((perm) => userPerms.includes(perm));
      if (hasAll) {
        next();
        return;
      }
    }

    res.status(403).json({ error: 'Insufficient permissions for this action' });
  };
};

export const hasPermission = (user: TokenPayload | undefined, permission: string): boolean => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role === 'EMPLOYEE') {
    return (user.permissions || []).includes(permission);
  }
  return false;
};
