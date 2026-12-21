import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { getAllSettings, upsertSettings } from '../services/setting.service';

export async function getSettings(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const settings = await getAllSettings();
    res.json(settings);
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = req.body;
    const settings = await upsertSettings(data);
    res.json(settings);
  } catch (error) {
    next(error);
  }
}

export async function exportBackup(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [users, books, orders, settings, codes] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          permissions: true,
          managedById: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.book.findMany(),
      prisma.order.findMany({ include: { items: true } }),
      prisma.setting.findMany(),
      prisma.redeemCode.findMany(),
    ]);

    const backupData = {
      timestamp: new Date().toISOString(),
      data: {
        users,
        books,
        orders,
        settings,
        codes,
      },
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=bookstore_backup_${Date.now()}.json`);
    res.send(JSON.stringify(backupData, null, 2));
  } catch (error) {
    next(error);
  }
}
