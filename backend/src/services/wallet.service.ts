import { prisma } from '../config/database';
import { TransactionType, TransactionReason, Prisma } from '@prisma/client';

export interface WalletTransactionInput {
  walletId: string;
  amount: number;
  type: TransactionType;
  reason: TransactionReason;
  description?: string;
  orderId?: string;
  redeemCodeId?: string;
}

export async function createWalletTransaction(
  tx: Prisma.TransactionClient,
  input: WalletTransactionInput
): Promise<void> {
  const wallet = await tx.wallet.findUnique({
    where: { id: input.walletId },
  });

  if (!wallet) {
    throw new Error('Wallet not found');
  }

  if (input.type === 'DEBIT' && wallet.balance < input.amount) {
    throw new Error('Insufficient balance');
  }

  const newBalance =
    input.type === 'CREDIT'
      ? wallet.balance + input.amount
      : wallet.balance - input.amount;

  // Update wallet balance
  await tx.wallet.update({
    where: { id: input.walletId },
    data: { balance: newBalance },
  });

  // Create transaction history record
  await tx.transactionHistory.create({
    data: {
      type: input.type,
      reason: input.reason,
      amount: input.amount,
      balanceAfter: newBalance,
      description: input.description,
      walletId: input.walletId,
      orderId: input.orderId,
      redeemCodeId: input.redeemCodeId,
    },
  });
}

export async function getWalletWithHistory(userId: string) {
  return prisma.wallet.findUnique({
    where: { userId },
    include: {
      transactions: {
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            select: {
              id: true,
              status: true,
              items: {
                include: {
                  book: {
                    select: { title: true, author: true },
                  },
                },
              },
            },
          },
          redeemCode: {
            select: { code: true },
          },
        },
      },
    },
  });
}
