import { Router, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { authenticate, requirePermission, hasPermission, AuthenticatedRequest } from '../middleware/auth';

const router = Router();

const MODULE_PERMISSION_MAP: Record<string, string> = {
  books: 'manage_books',
  orders: 'manage_orders',
  users: 'manage_users',
  wallets: 'manage_wallets',
  codes: 'manage_codes',
  reports: 'view_reports',
};

const REVENUE_STATUSES = [
  'APPROVED_FOR_PURCHASE',
  'AWAITING_SHIPPING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'PURCHASED',
  'COMPLETED',
];

function getCutoffDate(period: string | undefined): Date | null {
  if (!period || period === 'all') return null;
  const now = new Date();
  if (period === 'today') return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'week') return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  if (period === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === 'year') return new Date(now.getFullYear(), 0, 1);
  return null;
}

router.use(authenticate);
router.use(requirePermission('export_data'));

router.get('/:module', async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const moduleName = String(req.params.module || '').toLowerCase();
    const requiredPerm = MODULE_PERMISSION_MAP[moduleName];

    if (!requiredPerm) {
      res.status(400).json({ error: `Unsupported export module: ${moduleName}` });
      return;
    }

    if (!hasPermission(req.user, requiredPerm)) {
      res.status(403).json({ error: `Missing permission "${requiredPerm}" to export ${moduleName}` });
      return;
    }

    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toUpperCase();
    const category = String(req.query.category || '').trim().toLowerCase();
    const role = String(req.query.role || '').trim().toUpperCase();
    const period = String(req.query.period || 'all').trim().toLowerCase();
    const cutoff = getCutoffDate(period);

    const filters = { search, status, category, role, period };
    const generatedAt = new Date().toISOString();

    if (moduleName === 'books') {
      let books = await prisma.book.findMany({ orderBy: { createdAt: 'desc' } });
      if (search) {
        books = books.filter((b: any) =>
          (b.title || '').toLowerCase().includes(search) ||
          (b.author || '').toLowerCase().includes(search) ||
          (b.isbn || '').toLowerCase().includes(search)
        );
      }
      if (category && category !== 'all') {
        books = books.filter((b: any) => (b.category || '').toLowerCase() === category);
      }
      if (status === 'AVAILABLE') {
        books = books.filter((b: any) => b.isAvailable !== false);
      } else if (status === 'UNAVAILABLE') {
        books = books.filter((b: any) => b.isAvailable === false);
      }

      const rows = books.map((b: any) => ({
        id: b.id,
        title: b.title,
        author: b.author,
        isbn: b.isbn,
        category: b.category || '',
        section: b.section || '',
        price: Number(((b.price || 0) / 100).toFixed(2)),
        stock: Number(b.stock || 0),
        isAvailable: b.isAvailable !== false,
        createdAt: b.createdAt,
      }));

      res.json({
        module: 'books',
        generatedAt,
        filters,
        rows,
        summary: {
          totalBooks: rows.length,
          availableBooks: rows.filter((r: any) => r.isAvailable).length,
          unavailableBooks: rows.filter((r: any) => !r.isAvailable).length,
          totalStock: rows.reduce((s: number, r: any) => s + r.stock, 0),
        },
      });
      return;
    }

    if (moduleName === 'orders' || moduleName === 'reports') {
      let orders = await prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          items: { include: { book: { select: { title: true, author: true, category: true } } } },
        },
      });

      if (cutoff) {
        orders = orders.filter((o: any) => new Date(o.createdAt) >= cutoff);
      }
      if (status && status !== 'ALL') {
        orders = orders.filter((o: any) => o.status === status);
      }
      if (search) {
        orders = orders.filter((o: any) =>
          o.id.toLowerCase().includes(search) ||
          (o.user?.name || '').toLowerCase().includes(search) ||
          (o.user?.email || '').toLowerCase().includes(search)
        );
      }

      const rows = orders.map((o: any) => ({
        id: o.id,
        shortId: o.id.slice(0, 8).toUpperCase(),
        customerName: o.user?.name || '',
        customerEmail: o.user?.email || '',
        itemsCount: (o.items || []).reduce((s: number, i: any) => s + (i.quantity || 0), 0),
        itemsSummary: (o.items || [])
          .map((i: any) => `${i.book?.title || 'Book'} x${i.quantity}`)
          .join(', '),
        total: Number(((o.total || 0) / 100).toFixed(2)),
        status: o.status,
        reviewStatus: o.reviewStatus || 'OPEN',
        isCharged: Boolean(o.isCharged),
        createdAt: o.createdAt,
      }));

      const totalRevenue = orders
        .filter((o: any) => REVENUE_STATUSES.includes(o.status))
        .reduce((s: number, o: any) => s + (o.total || 0), 0);

      const bookSalesMap = new Map<string, { title: string; author: string; category: string; quantity: number; revenue: number }>();
      for (const o of orders) {
        if (!REVENUE_STATUSES.includes(o.status)) continue;
        for (const item of o.items || []) {
          const unit = item.unitPrice ?? 0;
          const key = item.bookId || item.book?.title || 'unknown';
          const prev = bookSalesMap.get(key) || {
            title: item.book?.title || 'Unknown',
            author: item.book?.author || '',
            category: item.book?.category || '',
            quantity: 0,
            revenue: 0,
          };
          prev.quantity += item.quantity || 0;
          prev.revenue += unit * (item.quantity || 0);
          bookSalesMap.set(key, prev);
        }
      }

      const bestSellers = Array.from(bookSalesMap.values())
        .sort((a, b) => b.revenue - a.revenue)
        .map((b) => ({
          title: b.title,
          author: b.author,
          category: b.category,
          quantity: b.quantity,
          revenue: Number((b.revenue / 100).toFixed(2)),
        }));

      res.json({
        module: moduleName,
        generatedAt,
        filters,
        rows,
        bestSellers,
        summary: {
          totalOrders: orders.length,
          totalRevenue: Number((totalRevenue / 100).toFixed(2)),
          pendingOrders: orders.filter((o: any) => o.status === 'PENDING').length,
          deliveredOrders: orders.filter((o: any) => ['DELIVERED', 'COMPLETED'].includes(o.status)).length,
          refundedOrCancelled: orders.filter((o: any) => ['REFUNDED', 'CANCELLED'].includes(o.status)).length,
          avgOrderValue:
            orders.length > 0
              ? Number((totalRevenue / Math.max(1, orders.filter((o: any) => REVENUE_STATUSES.includes(o.status)).length) / 100).toFixed(2))
              : 0,
        },
      });
      return;
    }

    if (moduleName === 'users') {
      let users = await prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          permissions: true,
          managedById: true,
          createdAt: true,
          wallet: { select: { balance: true } },
          orders: { select: { total: true, status: true } },
          _count: { select: { orders: true } },
        },
      });

      if (role && role !== 'ALL') {
        users = users.filter((u: any) => u.role === role);
      }
      if (status === 'ACTIVE') {
        users = users.filter((u: any) => u.isActive);
      } else if (status === 'INACTIVE') {
        users = users.filter((u: any) => !u.isActive);
      }
      if (search) {
        users = users.filter((u: any) =>
          (u.name || '').toLowerCase().includes(search) ||
          (u.email || '').toLowerCase().includes(search)
        );
      }

      const rows = users.map((u: any) => {
        const totalSpent = (u.orders || [])
          .filter((o: any) => o.status !== 'CANCELLED' && o.status !== 'REFUNDED')
          .reduce((sum: number, o: any) => sum + (o.total || 0), 0);
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          isActive: Boolean(u.isActive),
          permissions: (u.permissions || []).join(', '),
          walletBalance: Number(((u.wallet?.balance || 0) / 100).toFixed(2)),
          ordersCount: Number(u._count?.orders || 0),
          totalSpent: Number((totalSpent / 100).toFixed(2)),
          createdAt: u.createdAt,
        };
      });

      res.json({
        module: 'users',
        generatedAt,
        filters,
        rows,
        summary: {
          totalUsers: rows.length,
          admins: rows.filter((r: any) => r.role === 'ADMIN').length,
          employees: rows.filter((r: any) => r.role === 'EMPLOYEE').length,
          customers: rows.filter((r: any) => r.role === 'CUSTOMER').length,
          activeUsers: rows.filter((r: any) => r.isActive).length,
        },
      });
      return;
    }

    if (moduleName === 'wallets') {
      let wallets = await prisma.wallet.findMany({
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
          transactions: { orderBy: { createdAt: 'desc' }, take: 5 },
        },
      });

      if (role && role !== 'ALL') {
        wallets = wallets.filter((w: any) => w.user?.role === role);
      }
      if (search) {
        wallets = wallets.filter((w: any) =>
          (w.user?.name || '').toLowerCase().includes(search) ||
          (w.user?.email || '').toLowerCase().includes(search)
        );
      }

      const rows = wallets.map((w: any) => ({
        walletId: w.id,
        userName: w.user?.name || '',
        userEmail: w.user?.email || '',
        role: w.user?.role || '',
        balance: Number(((w.balance || 0) / 100).toFixed(2)),
        recentTransactionsCount: (w.transactions || []).length,
      }));

      res.json({
        module: 'wallets',
        generatedAt,
        filters,
        rows,
        summary: {
          totalWallets: rows.length,
          totalBalance: Number(rows.reduce((s: number, r: any) => s + r.balance, 0).toFixed(2)),
        },
      });
      return;
    }

    if (moduleName === 'codes') {
      let codes = await prisma.redeemCode.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          transactions: {
            select: {
              wallet: {
                select: {
                  user: { select: { name: true, email: true } },
                },
              },
            },
          },
        },
      });

      if (status === 'USED') {
        codes = codes.filter((c: any) => c.isUsed);
      } else if (status === 'UNUSED') {
        codes = codes.filter((c: any) => !c.isUsed);
      }
      if (search) {
        codes = codes.filter((c: any) => {
          const usedBy = c.transactions?.[0]?.wallet?.user;
          return (
            (c.code || '').toLowerCase().includes(search) ||
            (usedBy?.email || '').toLowerCase().includes(search) ||
            (usedBy?.name || '').toLowerCase().includes(search)
          );
        });
      }

      const rows = codes.map((c: any) => {
        const usedBy = c.transactions?.[0]?.wallet?.user;
        return {
          id: c.id,
          code: c.code,
          amount: Number(((c.amount || 0) / 100).toFixed(2)),
          isUsed: Boolean(c.isUsed),
          usedByName: usedBy?.name || '',
          usedByEmail: usedBy?.email || '',
          usedAt: c.usedAt || null,
          expiresAt: c.expiresAt || null,
          createdAt: c.createdAt,
        };
      });

      res.json({
        module: 'codes',
        generatedAt,
        filters,
        rows,
        summary: {
          totalCodes: rows.length,
          usedCodes: rows.filter((r: any) => r.isUsed).length,
          unusedCodes: rows.filter((r: any) => !r.isUsed).length,
          totalValue: Number(rows.reduce((s: number, r: any) => s + r.amount, 0).toFixed(2)),
        },
      });
      return;
    }
  } catch (error) {
    next(error);
  }
});

export default router;
