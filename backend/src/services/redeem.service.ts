import { prisma } from '../config/database';
import { createWalletTransaction } from './wallet.service';
import { generateBatchRedeemCodes } from '../utils/redeemCode';

export async function redeemCode(userId: string, code: string) {
  return prisma.$transaction(async (tx: any) => {
    // Find the code (case-insensitive)
    const redeemCode = await tx.redeemCode.findFirst({
      where: {
        code: { equals: code, mode: 'insensitive' },
      },
    });

    if (!redeemCode) {
      throw Object.assign(new Error('Invalid redeem code'), { statusCode: 404 });
    }

    if (redeemCode.isUsed) {
      throw Object.assign(new Error('Code has already been redeemed'), { statusCode: 400 });
    }

    if (redeemCode.expiresAt && new Date() > redeemCode.expiresAt) {
      throw Object.assign(new Error('Code has expired'), { statusCode: 400 });
    }

    // Get user's wallet
    const wallet = await tx.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw Object.assign(new Error('Wallet not found'), { statusCode: 404 });
    }

    // Mark code as used
    await tx.redeemCode.update({
      where: { id: redeemCode.id },
      data: {
        isUsed: true,
        usedById: userId,
        usedAt: new Date(),
      },
    });

    // Credit wallet
    await createWalletTransaction(tx, {
      walletId: wallet.id,
      amount: redeemCode.amount,
      type: 'CREDIT',
      reason: 'REDEEM',
      description: `Redeemed code ${redeemCode.code}`,
      redeemCodeId: redeemCode.id,
    });

    return {
      success: true,
      amount: redeemCode.amount,
      newBalance: wallet.balance + redeemCode.amount,
    };
  });
}

export async function generateRedeemCodes(
  count: number,
  amount: number,
  expiresAt?: Date
) {
  const codes = generateBatchRedeemCodes(count);

  const created = await prisma.redeemCode.createMany({
    data: codes.map((code) => ({
      code,
      amount,
      expiresAt,
    })),
    skipDuplicates: true,
  });

  return { count: created.count, codes };
}

export async function getRedeemCodes() {
  return prisma.redeemCode.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      transactions: {
        select: {
          wallet: {
            select: {
              user: {
                select: { name: true, email: true },
              },
            },
          },
        },
      },
    },
  });
}

export async function getFilteredRedeemCodes(filters: {
  status?: string;
  period?: string;
  search?: string;
}) {
  const where: any = {};
  const orConditions: any[] = [];

  if (filters.status === 'used') {
    where.isUsed = true;
  } else if (filters.status === 'expired') {
    where.isUsed = false;
    where.expiresAt = { not: null, lt: new Date() };
  } else if (filters.status === 'active') {
    where.isUsed = false;
    orConditions.push({ expiresAt: null });
    orConditions.push({ expiresAt: { gte: new Date() } });
  }

  if (filters.period && filters.period !== 'all') {
    const now = new Date();
    let startDate = new Date(0);
    switch (filters.period) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 30);
        break;
    }
    where.createdAt = { gte: startDate };
  }

  if (filters.search) {
    orConditions.push({ code: { contains: filters.search, mode: 'insensitive' } });
    orConditions.push({
      transactions: {
        some: {
          wallet: {
            user: {
              name: { contains: filters.search, mode: 'insensitive' },
            },
          },
        },
      },
    });
  }

  if (orConditions.length > 0) {
    where.OR = orConditions;
  }

  return prisma.redeemCode.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      transactions: {
        select: {
          wallet: {
            select: {
              user: {
                select: { name: true, email: true },
              },
            },
          },
        },
      },
    },
  });
}

export async function updateRedeemCode(
  id: string,
  data: { amount?: number; expiresAt?: Date | null }
) {
  const existing = await prisma.redeemCode.findUnique({ where: { id } });
  if (!existing) {
    throw Object.assign(new Error('Redeem code not found'), { statusCode: 404 });
  }
  if (existing.isUsed) {
    throw Object.assign(new Error('Cannot edit a redeemed code'), { statusCode: 400 });
  }

  return prisma.redeemCode.update({
    where: { id },
    data: {
      ...(data.amount !== undefined ? { amount: data.amount } : {}),
      ...(data.expiresAt !== undefined ? { expiresAt: data.expiresAt } : {}),
    },
    include: {
      transactions: {
        select: {
          wallet: {
            select: {
              user: {
                select: { name: true, email: true },
              },
            },
          },
        },
      },
    },
  });
}

export async function deleteRedeemCode(id: string) {
  const existing = await prisma.redeemCode.findUnique({ where: { id } });
  if (!existing) {
    throw Object.assign(new Error('Redeem code not found'), { statusCode: 404 });
  }
  if (existing.isUsed) {
    throw Object.assign(new Error('Cannot delete a redeemed code'), { statusCode: 400 });
  }

  await prisma.redeemCode.delete({ where: { id } });
  return { success: true, id };
}
