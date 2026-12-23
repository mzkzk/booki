import { Request, Response, NextFunction } from 'express';
import { prisma, TransactionType, TransactionReason } from '../config/database';
import { getWalletWithHistory, createWalletTransaction } from '../services/wallet.service';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getMyWallet(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const wallet = await getWalletWithHistory(req.user!.userId);

    if (!wallet) {
      res.status(404).json({ error: 'Wallet not found' });
      return;
    }

    res.json(wallet);
  } catch (error) {
    next(error);
  }
}

export async function adminRecharge(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userIdentifier, amount, type, reason } = req.body;

    // Find user by ID or email
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { id: userIdentifier },
          { email: userIdentifier },
        ],
      },
      include: { wallet: true },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (!user.wallet) {
      res.status(404).json({ error: 'User wallet not found' });
      return;
    }

    const transactionType = type as TransactionType;
    const transactionReason = TransactionReason.ADMIN_RECHARGE;

    await prisma.$transaction(async (tx: any) => {
      await createWalletTransaction(tx, {
        walletId: user.wallet!.id,
        amount,
        type: transactionType,
        reason: transactionReason,
        description: `Admin ${transactionType.toLowerCase()}: ${reason}`,
      });
    });

    const updatedWallet = await prisma.wallet.findUnique({
      where: { id: user.wallet.id },
      include: { user: { select: { name: true, email: true } } },
    });

    res.json({
      success: true,
      wallet: updatedWallet,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAllWallets(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const wallets = await prisma.wallet.findMany({
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true },
        },
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true },
        },
        _count: {
          select: { transactions: true },
        },
      },
      orderBy: { user: { createdAt: 'desc' } },
    });
    res.json(
      wallets.map(({ transactions, ...w }) => ({
        ...w,
        lastTransactionAt: transactions[0]?.createdAt ?? null,
      }))
    );
  } catch (error) {
    next(error);
  }
}

export async function getWalletByUserId(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.params.userId as string;
    const wallet = await getWalletWithHistory(userId);
    if (!wallet) {
      res.status(404).json({ error: 'Wallet not found' });
      return;
    }
    res.json(wallet);
  } catch (error) {
    next(error);
  }
}
