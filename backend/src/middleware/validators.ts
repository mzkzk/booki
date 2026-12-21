import { z } from 'zod';
import { ALL_PERMISSIONS } from '../config/database';

const permissionEnum = z.enum(ALL_PERMISSIONS as unknown as [string, ...string[]]);

// Auth validators
export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const resetPasswordSchema = z.object({
  code: z.string().length(6, 'Code must be 6 digits'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const adminCreateUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['CUSTOMER', 'EMPLOYEE', 'ADMIN']).default('CUSTOMER'),
  permissions: z.array(permissionEnum).optional().default([]),
});

export const adminUpdateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  role: z.enum(['CUSTOMER', 'EMPLOYEE', 'ADMIN']).optional(),
  permissions: z.array(permissionEnum).optional(),
});

// Book validators
export const createBookSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  author: z.string().min(1, 'Author is required'),
  isbn: z.string().min(1, 'ISBN is required'),
  price: z.number().int().positive('Price must be a positive integer (in cents)'),
  stock: z.number().int().nonnegative('Stock cannot be negative'),
  isAvailable: z.boolean().optional().default(true),
  description: z.string().optional(),
  coverImage: z.string().optional().or(z.literal('')),
  section: z.string().optional().or(z.literal('')),
  category: z.string().optional().or(z.literal('')),
});

export const updateBookSchema = createBookSchema.partial();

export const updateBookAvailabilitySchema = z.object({
  isAvailable: z.boolean(),
});

// Wallet validators
export const redeemCodeSchema = z.object({
  code: z.string().regex(/^BK-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, 'Invalid code format'),
});

export const adminRedeemSchema = z.object({
  targetUserId: z.string().uuid('Invalid user ID'),
  code: z.string().regex(/^BK-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, 'Invalid code format'),
});

export const adminRechargeSchema = z.object({
  userIdentifier: z.string().min(1, 'User ID or Email is required'),
  amount: z.number().int().positive('Amount must be positive (in cents)'),
  type: z.enum(['CREDIT', 'DEBIT']),
  reason: z.string().min(1, 'Reason is required'),
});

// Cart validators
export const addToCartSchema = z.object({
  bookId: z.string().uuid('Invalid book ID'),
  quantity: z.number().int().positive().default(1),
});

// Order validators
export const createOrderSchema = z.object({
  cartItemIds: z.array(z.string().uuid()).min(1, 'At least one cart item is required'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'PENDING',
    'APPROVED_FOR_PURCHASE',
    'AWAITING_SHIPPING',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'PURCHASED',
    'COMPLETED',
    'REFUNDED',
    'CANCELLED',
  ]),
});

// Redeem code generation
export const generateCodesSchema = z.object({
  count: z.number().int().min(1).max(100),
  amount: z.number().int().positive(),
  expiresAt: z.string().datetime().optional(),
});

export const updateCodeSchema = z.object({
  amount: z.number().int().positive('Amount must be positive (in cents)').optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});
