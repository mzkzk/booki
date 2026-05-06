import { prisma } from '../config/database';
import { createWalletTransaction } from './wallet.service';
import { generateBatchRedeemCodes } from '../utils/redeemCode';

export async function redeemCode(userId: string, code: string) {
  return prisma.$transaction(async (tx) => {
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
