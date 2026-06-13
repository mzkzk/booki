import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';

export async function getBooks(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const books = await prisma.book.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(books);
  } catch (error) {
    next(error);
  }
}

export async function getBookById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const book = await prisma.book.findUnique({
      where: { id: req.params.id },
    });

    if (!book) {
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
    const book = await prisma.book.create({
      data: req.body,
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
      where: { id: req.params.id },
      data: req.body,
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
      where: { id: req.params.id },
    });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

export async function getShopStats(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [totalBooks, totalUsers] = await Promise.all([
      prisma.book.count(),
      prisma.wallet.count(),
    ]);
    res.json({ totalBooks, totalUsers });
  } catch (error) {
    next(error);
  }
}
