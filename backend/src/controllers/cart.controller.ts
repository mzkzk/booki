import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getCart(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cartItems = await prisma.cartItem.findMany({
      where: { userId: req.user!.userId },
      include: {
        book: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(cartItems);
  } catch (error) {
    next(error);
  }
}

export async function addToCart(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { bookId, quantity } = req.body;
    const userId = req.user!.userId;

    // Check if book exists and has stock
    const book = await prisma.book.findUnique({
      where: { id: bookId },
    });

    if (!book) {
      res.status(404).json({ error: 'Book not found' });
      return;
    }

    if (book.isAvailable === false) {
      res.status(400).json({ error: 'This book is currently unavailable' });
      return;
    }

    if (book.stock < quantity) {
      res.status(400).json({ error: 'Insufficient stock' });
      return;
    }

    // Upsert cart item
    const cartItem = await prisma.cartItem.upsert({
      where: {
        userId_bookId: {
          userId,
          bookId,
        },
      },
      update: {
        quantity: { increment: quantity },
      },
      create: {
        userId,
        bookId,
        quantity,
      },
      include: {
        book: true,
      },
    });

    res.status(201).json(cartItem);
  } catch (error) {
    next(error);
  }
}

export async function updateCartItem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { quantity } = req.body;
    const id = req.params.id as string;

    const existing = await prisma.cartItem.findUnique({
      where: { id },
      include: { book: true },
    });
    if (!existing || existing.userId !== req.user!.userId) {
      res.status(404).json({ error: 'Cart item not found' });
      return;
    }

    if (quantity <= 0) {
      await prisma.cartItem.delete({
        where: { id },
      });
      res.json({ removed: true });
      return;
    }

    if (existing.book.isAvailable === false) {
      res.status(400).json({ error: 'This book is currently unavailable' });
      return;
    }

    const cartItem = await prisma.cartItem.update({
      where: { id },
      data: { quantity },
      include: { book: true },
    });

    res.json(cartItem);
  } catch (error) {
    next(error);
  }
}

export async function removeFromCart(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const existing = await prisma.cartItem.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.user!.userId) {
      res.status(404).json({ error: 'Cart item not found' });
      return;
    }
    await prisma.cartItem.delete({
      where: { id },
    });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

export async function clearCart(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await prisma.cartItem.deleteMany({
      where: { userId: req.user!.userId },
    });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}
