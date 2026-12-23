import {
  PrismaClient,
  Prisma,
  Role,
  TransactionType,
  TransactionReason,
  OrderStatus,
  ReviewStatus,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from './env';

export const ALL_PERMISSIONS = [
  'manage_books',
  'manage_orders',
  'manage_codes',
  'manage_wallets',
  'view_reports',
  'manage_settings',
  'export_data',
  'manage_users',
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export function normalizeDatabaseUrl(url: string): string {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.endsWith('.render.com') && !parsed.searchParams.has('sslmode')) {
      parsed.searchParams.set('sslmode', 'verify-full');
      return parsed.toString();
    }
  } catch {
    return url;
  }
  return url;
}

const adapter = new PrismaPg({ connectionString: normalizeDatabaseUrl(env.DATABASE_URL) });

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export {
  Prisma,
  Role,
  TransactionType,
  TransactionReason,
  OrderStatus,
  ReviewStatus,
};
