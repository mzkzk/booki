import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthenticatedRequest, hasPermission } from '../middleware/auth';

export async function getBooks(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const canManageBooks = hasPermission(req.user, 'manage_books');
    const includeUnavailable = canManageBooks && req.query.all === 'true';

    const books = await prisma.book.findMany({
      where: includeUnavailable ? undefined : { isAvailable: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(books);
  } catch (error) {
    next(error);
  }
}

export async function getBookById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const book = await prisma.book.findUnique({
      where: { id: req.params.id as string },
    });

    if (!book) {
      res.status(404).json({ error: 'Book not found' });
      return;
    }

    const canManageBooks = hasPermission(req.user, 'manage_books');
    const includeUnavailable = canManageBooks && req.query.all === 'true';
    if (book.isAvailable === false && !includeUnavailable) {
      res.status(404).json({ error: 'Book not found' });
      return;
    }

    res.json(book);
  } catch (error) {
    next(error);
  }
}

export async function createBook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = {
      ...req.body,
      isAvailable: req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : true,
    };
    const book = await prisma.book.create({
      data,
    });
    res.status(201).json(book);
  } catch (error) {
    next(error);
  }
}

export async function updateBook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const book = await prisma.book.update({
      where: { id: req.params.id as string },
      data: req.body,
    });
    res.json(book);
  } catch (error) {
    next(error);
  }
}

export async function updateBookAvailability(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const existing = await prisma.book.findUnique({
      where: { id },
    });
    if (!existing) {
      res.status(404).json({ error: 'Book not found' });
      return;
    }

    const book = await prisma.book.update({
      where: { id },
      data: { isAvailable: Boolean(req.body.isAvailable) },
    });
    res.json(book);
  } catch (error) {
    next(error);
  }
}

export async function deleteBook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await prisma.book.delete({
      where: { id: req.params.id as string },
    });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

export async function getShopStats(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const canManageBooks = hasPermission(req.user, 'manage_books');
    const includeUnavailable = canManageBooks && req.query.all === 'true';
    const [totalBooks, totalUsers] = await Promise.all([
      prisma.book.count(includeUnavailable ? undefined : { where: { isAvailable: true } }),
      prisma.wallet.count(),
    ]);
    res.json({ totalBooks, totalUsers });
  } catch (error) {
    next(error);
  }
}
