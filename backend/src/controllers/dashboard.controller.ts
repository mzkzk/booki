import { Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';

const REVENUE_STATUSES = [
  'APPROVED_FOR_PURCHASE',
  'AWAITING_SHIPPING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'PURCHASED',
  'COMPLETED',
];

const PROCESSING_STATUSES = [
  'PENDING',
  'APPROVED_FOR_PURCHASE',
  'AWAITING_SHIPPING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'PURCHASED',
];

const DONE_STATUSES = ['DELIVERED', 'COMPLETED'];

export async function getDashboardStats(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [totalBooks, wallets, orders, monthlyAgg, topBooksAgg] = await Promise.all([
      prisma.book.count(),
      prisma.wallet.findMany({ select: { id: true } }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          items: {
            include: {
              book: { select: { title: true, author: true } },
            },
          },
        },
      }),
      prisma.order.findMany({
        where: { createdAt: { gte: sixMonthsAgo } },
        select: { total: true, status: true, createdAt: true },
      }),
      prisma.orderItem.groupBy({
        by: ['bookId'],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
    ]);

    const totalUsers = wallets.length;
    const totalOrders = orders.length;

    const totalRevenue = orders
      .filter((o: any) => REVENUE_STATUSES.includes(o.status))
      .reduce((sum: number, o: any) => sum + o.total, 0);

    const orderStats = {
      completed: orders.filter((o: any) => DONE_STATUSES.includes(o.status)).length,
      processing: orders.filter((o: any) => PROCESSING_STATUSES.includes(o.status)).length,
      pending: orders.filter((o: any) => o.status === 'PENDING').length,
      cancelled: orders.filter((o: any) => o.status === 'CANCELLED').length,
      refunded: orders.filter((o: any) => o.status === 'REFUNDED').length,
    };

    const recentOrders = orders.slice(0, 5);

    const topBookIds = topBooksAgg.map((b: any) => b.bookId);
    const topBooksData = topBookIds.length > 0
      ? await prisma.book.findMany({
          where: { id: { in: topBookIds } },
          select: { id: true, title: true, author: true, coverImage: true },
        })
      : [];

    const topBookMap = new Map(topBooksData.map((b: any) => [b.id, b]));
    const topBooks = topBooksAgg
      .map((b: any) => topBookMap.get(b.bookId))
      .filter((b: any): b is NonNullable<typeof b> => b != null);

    const revenueData: { month: number; year: number; total: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = d.getMonth();
      const year = d.getFullYear();
      const key = `${year}-${String(month + 1).padStart(2, '0')}`;

      const monthRevenue = monthlyAgg
        .filter((o: any) => {
          const od = new Date(o.createdAt);
          return (
            `${od.getFullYear()}-${String(od.getMonth() + 1).padStart(2, '0')}` === key &&
            REVENUE_STATUSES.includes(o.status)
          );
        })
        .reduce((sum: number, o: any) => sum + o.total, 0);

      revenueData.push({ month, year, total: monthRevenue });
    }

    res.json({
      totalBooks,
      totalUsers,
      totalOrders,
      totalRevenue,
      revenueData,
      orderStats,
      recentOrders,
      topBooks,
    });
  } catch (error) {
    next(error);
  }
}
