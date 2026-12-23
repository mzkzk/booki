import { prisma, OrderStatus, ReviewStatus } from '../config/database';
import { createWalletTransaction } from './wallet.service';
import { notifyOrderStatusChange } from './notification.service';

const CHARGING_STATUSES: string[] = [
  OrderStatus.APPROVED_FOR_PURCHASE,
  OrderStatus.AWAITING_SHIPPING,
  OrderStatus.SHIPPED,
  OrderStatus.OUT_FOR_DELIVERY,
  OrderStatus.DELIVERED,
  OrderStatus.PURCHASED,
  OrderStatus.COMPLETED,
];

const REVERSAL_STATUSES: string[] = [OrderStatus.REFUNDED, OrderStatus.CANCELLED];

const TX_OPTIONS = {
  maxWait: 10000,
  timeout: 15000,
};

const ORDER_INCLUDE = {
  user: {
    select: { name: true, email: true },
  },
  items: {
    include: {
      book: {
        select: { title: true, author: true },
      },
    },
  },
};

export async function createOrder(userId: string, cartItemIds: string[]) {
  const order = await prisma.$transaction(async (tx: any) => {
    // Fetch cart items with book details
    const cartItems = await tx.cartItem.findMany({
      where: {
        id: { in: cartItemIds },
        userId,
      },
      include: {
        book: true,
      },
    });

    if (cartItems.length === 0) {
      throw Object.assign(new Error('No valid cart items found'), { statusCode: 400 });
    }

    // Validate book availability & stock
    for (const item of cartItems) {
      if (item.book.isAvailable === false) {
        throw Object.assign(
          new Error(`"${item.book.title}" is currently unavailable`),
          { statusCode: 400 }
        );
      }
      if (item.book.stock < item.quantity) {
        throw Object.assign(
          new Error(`Insufficient stock for "${item.book.title}"`),
          { statusCode: 400 }
        );
      }
    }

    // Calculate total server-side from current book prices
    const total = cartItems.reduce(
      (sum: number, item: any) => sum + item.book.price * item.quantity,
      0
    );

    // Ensure wallet exists and has sufficient balance
    const wallet = await tx.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw Object.assign(new Error('Wallet not found'), { statusCode: 404 });
    }

    if (wallet.balance < total) {
      throw Object.assign(
        new Error(
          `Insufficient balance. Required: ${(total / 100).toFixed(2)}, Available: ${(wallet.balance / 100).toFixed(2)}`
        ),
        { statusCode: 400 }
      );
    }

    // Bug fix: New storefront orders always start as PENDING for review (not PURCHASED)
    const createdOrder = await tx.order.create({
      data: {
        userId,
        total,
        status: OrderStatus.PENDING,
        reviewStatus: ReviewStatus.OPEN,
        isCharged: false,
        stockDeducted: false,
        items: {
          create: cartItems.map((item: any) => ({
            bookId: item.bookId,
            quantity: item.quantity,
            unitPrice: item.book.price,
          })),
        },
      },
      include: {
        user: {
          select: { name: true, email: true },
        },
        items: {
          include: {
            book: {
              select: { title: true, author: true },
            },
          },
        },
      },
    });

    // Clear submitted cart items
    await tx.cartItem.deleteMany({
      where: { id: { in: cartItemIds }, userId },
    });

    return createdOrder;
  }, TX_OPTIONS);

  // Notify customer that order is received and pending review
  await notifyOrderStatusChange({
    userId: order.userId,
    orderId: order.id,
    status: OrderStatus.PENDING,
  });

  return order;
}

async function ensureOrderChargedAndStockDeducted(tx: any, order: any): Promise<{ isCharged: boolean; stockDeducted: boolean }> {
  let isCharged = Boolean(order.isCharged);
  let stockDeducted = Boolean(order.stockDeducted);

  if (!isCharged) {
    const wallet = await tx.wallet.findUnique({ where: { userId: order.userId } });
    if (!wallet) {
      throw Object.assign(new Error('User wallet not found'), { statusCode: 404 });
    }
    if (wallet.balance < order.total) {
      throw Object.assign(
        new Error(
          `Insufficient wallet balance to finalize order. Required: ${(order.total / 100).toFixed(2)}, Available: ${(wallet.balance / 100).toFixed(2)}`
        ),
        { statusCode: 400 }
      );
    }

    await createWalletTransaction(tx, {
      walletId: wallet.id,
      amount: order.total,
      type: 'DEBIT',
      reason: 'PURCHASE',
      description: `Purchase: Order #${order.id.slice(0, 8)}`,
      orderId: order.id,
    });
    isCharged = true;
  }

  if (!stockDeducted) {
    for (const item of order.items) {
      const book = await tx.book.findUnique({ where: { id: item.bookId } });
      if (!book || book.stock < item.quantity) {
        throw Object.assign(
          new Error(`Insufficient stock for "${book?.title || item.bookId}"`),
          { statusCode: 400 }
        );
      }
      await tx.book.update({
        where: { id: item.bookId },
        data: { stock: { decrement: item.quantity } },
      });
    }
    stockDeducted = true;
  }

  return { isCharged, stockDeducted };
}

async function ensureOrderReversedAndStockRestored(
  tx: any,
  order: any,
  reason: 'REFUND' | 'REVIEW_REVERSAL',
  description: string
): Promise<{ isCharged: boolean; stockDeducted: boolean }> {
  let isCharged = Boolean(order.isCharged);
  let stockDeducted = Boolean(order.stockDeducted);

  if (isCharged) {
    const wallet = await tx.wallet.findUnique({ where: { userId: order.userId } });
    if (!wallet) {
      throw Object.assign(new Error('User wallet not found'), { statusCode: 404 });
    }

    await createWalletTransaction(tx, {
      walletId: wallet.id,
      amount: order.total,
      type: 'CREDIT',
      reason,
      description,
      orderId: order.id,
    });
    isCharged = false;
  }

  if (stockDeducted) {
    for (const item of order.items) {
      await tx.book.update({
        where: { id: item.bookId },
        data: { stock: { increment: item.quantity } },
      });
    }
    stockDeducted = false;
  }

  return { isCharged, stockDeducted };
}

export async function closeOrderReview(orderId: string) {
  const updated = await prisma.$transaction(async (tx: any) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        user: { include: { wallet: true } },
      },
    });

    if (!order) {
      throw Object.assign(new Error('Order not found'), { statusCode: 404 });
    }

    if (order.status === OrderStatus.REFUNDED || order.status === OrderStatus.CANCELLED) {
      throw Object.assign(
        new Error('Cannot close review for a cancelled or refunded order'),
        { statusCode: 400 }
      );
    }

    const { isCharged, stockDeducted } = await ensureOrderChargedAndStockDeducted(tx, order);

    return tx.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.PURCHASED,
        reviewStatus: ReviewStatus.CLOSED,
        isCharged,
        stockDeducted,
      },
      include: ORDER_INCLUDE,
    });
  }, TX_OPTIONS);

  await notifyOrderStatusChange({
    userId: updated.userId,
    orderId: updated.id,
    status: OrderStatus.PURCHASED,
  });

  return updated;
}

export async function reopenOrderReview(orderId: string) {
  const updated = await prisma.$transaction(async (tx: any) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        user: { include: { wallet: true } },
      },
    });

    if (!order) {
      throw Object.assign(new Error('Order not found'), { statusCode: 404 });
    }

    if (order.status === OrderStatus.REFUNDED || order.status === OrderStatus.CANCELLED) {
      throw Object.assign(
        new Error('Cannot reopen review for a cancelled or refunded order'),
        { statusCode: 400 }
      );
    }

    const { isCharged, stockDeducted } = await ensureOrderReversedAndStockRestored(
      tx,
      order,
      'REVIEW_REVERSAL',
      `Review reopened reversal: Order #${order.id.slice(0, 8)}`
    );

    return tx.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.PENDING,
        reviewStatus: ReviewStatus.OPEN,
        isCharged,
        stockDeducted,
      },
      include: ORDER_INCLUDE,
    });
  }, TX_OPTIONS);

  await notifyOrderStatusChange({
    userId: updated.userId,
    orderId: updated.id,
    status: OrderStatus.PENDING,
    customTitle: `تم إعادة فتح مراجعة الطلب (#${updated.id.slice(0, 8).toUpperCase()})`,
    customMessage: 'تم إعادة فتح مراجعة طلبك وتحويله إلى قيد الانتظار وإرجاع المبلغ مؤقتاً للمحفظة.',
  });

  return updated;
}

export async function refundOrder(orderId: string, _adminId: string) {
  const result = await prisma.$transaction(async (tx: any) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        user: {
          include: { wallet: true },
        },
        transactionHistory: true,
      },
    });

    if (!order) {
      throw Object.assign(new Error('Order not found'), { statusCode: 404 });
    }

    if (order.status === OrderStatus.REFUNDED) {
      throw Object.assign(new Error('Order already refunded'), { statusCode: 400 });
    }

    const wasCharged = Boolean(order.isCharged);
    if (!wasCharged && !CHARGING_STATUSES.includes(order.status)) {
      throw Object.assign(
        new Error('Only charged orders can be refunded'),
        { statusCode: 400 }
      );
    }

    const { isCharged, stockDeducted } = await ensureOrderReversedAndStockRestored(
      tx,
      order,
      'REFUND',
      `Refund for Order #${order.id.slice(0, 8)}`
    );

    await tx.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.REFUNDED,
        reviewStatus: ReviewStatus.CLOSED,
        isCharged,
        stockDeducted,
      },
    });

    return {
      success: true,
      refundedAmount: wasCharged ? order.total : 0,
      userId: order.userId,
      orderId: order.id,
    };
  }, TX_OPTIONS);

  await notifyOrderStatusChange({
    userId: result.userId,
    orderId: result.orderId,
    status: OrderStatus.REFUNDED,
  });

  return { success: true, refundedAmount: result.refundedAmount };
}

export async function getUserOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      items: {
        include: {
          book: {
            select: { title: true, author: true, coverImage: true },
          },
        },
      },
    },
  });
}

export async function getAllOrders() {
  return prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    include: ORDER_INCLUDE,
  });
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const updated = await prisma.$transaction(async (tx: any) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        user: { include: { wallet: true } },
      },
    });

    if (!order) {
      throw Object.assign(new Error('Order not found'), { statusCode: 404 });
    }

    let isCharged = Boolean(order.isCharged);
    let stockDeducted = Boolean(order.stockDeducted);
    let reviewStatus: ReviewStatus = order.reviewStatus || ReviewStatus.OPEN;

    if (CHARGING_STATUSES.includes(status)) {
      const charged = await ensureOrderChargedAndStockDeducted(tx, order);
      isCharged = charged.isCharged;
      stockDeducted = charged.stockDeducted;
      reviewStatus = ReviewStatus.CLOSED;
    } else if (status === OrderStatus.PENDING) {
      const reversed = await ensureOrderReversedAndStockRestored(
        tx,
        order,
        'REVIEW_REVERSAL',
        `Returned to pending: Order #${order.id.slice(0, 8)}`
      );
      isCharged = reversed.isCharged;
      stockDeducted = reversed.stockDeducted;
      reviewStatus = ReviewStatus.OPEN;
    } else if (REVERSAL_STATUSES.includes(status)) {
      const reason = status === OrderStatus.REFUNDED ? 'REFUND' : 'REVIEW_REVERSAL';
      const reversed = await ensureOrderReversedAndStockRestored(
        tx,
        order,
        reason,
        `${status === OrderStatus.REFUNDED ? 'Refund' : 'Cancellation reversal'} for Order #${order.id.slice(0, 8)}`
      );
      isCharged = reversed.isCharged;
      stockDeducted = reversed.stockDeducted;
      reviewStatus = ReviewStatus.CLOSED;
    }

    return tx.order.update({
      where: { id: orderId },
      data: {
        status,
        reviewStatus,
        isCharged,
        stockDeducted,
      },
      include: ORDER_INCLUDE,
    });
  }, TX_OPTIONS);

  await notifyOrderStatusChange({
    userId: updated.userId,
    orderId: updated.id,
    status,
  });

  return updated;
}

export async function adminCreateOrder(userId: string, cartItemIds: string[]) {
  return createOrder(userId, cartItemIds);
}

export async function getUserCart(userId: string) {
  return prisma.cartItem.findMany({
    where: { userId },
    include: {
      book: {
        select: { id: true, title: true, price: true, stock: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}
