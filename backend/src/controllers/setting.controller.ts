import { Request, Response, NextFunction } from 'express';
import { getAllSettings, upsertSettings } from '../services/setting.service';

export async function getSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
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

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function exportBackup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [users, books, orders, settings, codes] = await Promise.all([
      prisma.user.findMany(),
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
      }
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=bookstore_backup_${new Date().getTime()}.json`);
    res.send(JSON.stringify(backupData, null, 2));
  } catch (error) {
    next(error);
  }
}
