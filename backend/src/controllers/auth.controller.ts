import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../config/database';
import {
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  verifyRefreshToken,
} from '../utils/jwt';
import { AuthenticatedRequest } from '../middleware/auth';
import { buildResetPasswordEmail } from '../utils/mail';
import { enqueueEmail } from '../services/emailWorker';

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password, name } = req.body;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
      },
    });

    // Create wallet for new user
    await prisma.wallet.create({
      data: {
        userId: user.id,
        balance: 0,
      },
    });

    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      permissions: user.permissions || [],
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    setAuthCookies(res, accessToken, refreshToken);

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        permissions: user.permissions || [],
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Account disabled. Please contact support.' });
      return;
    }

    const isValid = await bcrypt.compare(password, user.password);

    if (!isValid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      permissions: user.permissions || [],
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    setAuthCookies(res, accessToken, refreshToken);

    // Return role and permissions for frontend redirect logic
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        permissions: user.permissions || [],
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function refreshToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.refreshToken;

    if (!token) {
      res.status(401).json({ error: 'No refresh token' });
      return;
    }

    const decoded = verifyRefreshToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Account disabled' });
      return;
    }

    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      permissions: user.permissions || [],
    };

    const accessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);

    setAuthCookies(res, accessToken, newRefreshToken);

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

export async function logout(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    clearAuthCookies(res);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

export async function me(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        permissions: true,
        wallet: {
          select: { balance: true },
        },
      },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Account disabled' });
      return;
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email } = req.body;
    console.log('[AUTH] Forgot password request for:', email);

    const user = await prisma.user.findUnique({ where: { email } });

    // Always return success to prevent email enumeration
    if (!user) {
      console.log('[AUTH] No user found for email:', email);
      res.json({ message: 'If an account exists, a reset email has been sent.' });
      return;
    }

    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedCode = crypto.createHash('sha256').update(code).digest('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    console.log('[AUTH] Generated reset code:', code, '| Hashed:', hashedCode.slice(0, 10) + '...');

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetCode: hashedCode,
        passwordResetExpires: expires,
      },
    });

    console.log('[AUTH] Reset code stored in DB. Queueing email to:', user.email);

    const { subject, html } = buildResetPasswordEmail(code);

    enqueueEmail({
      to: user.email,
      subject,
      html,
      tag: 'auth:password-reset',
    });

    res.json({ message: 'If an account exists, a reset email has been sent.' });
  } catch (error) {
    console.error('[AUTH] Forgot password error:', error);
    next(error);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { code, password } = req.body;
    console.log('[AUTH] Reset password attempt with code:', code);

    const hashedCode = crypto.createHash('sha256').update(code).digest('hex');
    console.log('[AUTH] Hashed code for lookup:', hashedCode.slice(0, 10) + '...');

    const user = await prisma.user.findFirst({
      where: {
        passwordResetCode: hashedCode,
        passwordResetExpires: { gt: new Date() },
      },
    });

    if (!user) {
      console.log('[AUTH] No matching user found for code:', code);
      res.status(400).json({ error: 'Invalid or expired reset code' });
      return;
    }

    console.log('[AUTH] Code verified for user:', user.email, '| Resetting password...');

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetCode: null,
        passwordResetExpires: null,
      },
    });

    console.log('[AUTH] Password reset successful for:', user.email);
    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error('[AUTH] Reset password error:', error);
    next(error);
  }
}
