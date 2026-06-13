import { z } from 'zod';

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
  role: z.enum(['CUSTOMER', 'ADMIN']).default('CUSTOMER'),
});

// Book validators
export const createBookSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  author: z.string().min(1, 'Author is required'),
  isbn: z.string().min(1, 'ISBN is required'),
  price: z.number().int().positive('Price must be a positive integer (in cents)'),
  stock: z.number().int().nonnegative('Stock cannot be negative'),
  description: z.string().optional(),
  coverImage: z.string().optional().or(z.literal('')),
  section: z.string().optional().or(z.literal('')),
  category: z.string().optional().or(z.literal('')),
});

export const updateBookSchema = createBookSchema.partial();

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

// Redeem code generation
export const generateCodesSchema = z.object({
  count: z.number().int().min(1).max(100),
  amount: z.number().int().positive(),
  expiresAt: z.string().datetime().optional(),
});
