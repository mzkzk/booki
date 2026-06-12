import { prisma } from '../config/database';
import { createWalletTransaction } from './wallet.service';
import { OrderStatus } from '@prisma/client';

export async function createOrder(userId: string, cartItemIds: string[]) {
  return prisma.$transaction(async (tx) => {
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

    // Validate stock availability
    for (const item of cartItems) {
      if (item.book.stock < item.quantity) {
        throw Object.assign(
          new Error(`Insufficient stock for "${item.book.title}"`),
          { statusCode: 400 }
        );
      }
    }

    // Calculate total
    const total = cartItems.reduce(
      (sum, item) => sum + item.book.price * item.quantity,
      0
    );

    // Get wallet
    const wallet = await tx.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw Object.assign(new Error('Wallet not found'), { statusCode: 404 });
    }

    if (wallet.balance < total) {
      throw Object.assign(
        new Error(`Insufficient balance. Required: $${(total / 100).toFixed(2)}, Available: $${(wallet.balance / 100).toFixed(2)}`),
        { statusCode: 400 }
      );
    }

    // Create order
    const order = await tx.order.create({
      data: {
        userId,
        total,
        status: 'PURCHASED',
        items: {
          create: cartItems.map((item) => ({
            bookId: item.bookId,
            quantity: item.quantity,
            unitPrice: item.book.price,
          })),
        },
      },
      include: {
        items: {
          include: {
            book: {
              select: { title: true, author: true },
            },
          },
        },
      },
    });

    // Deduct from wallet
    await createWalletTransaction(tx, {
      walletId: wallet.id,
      amount: total,
      type: 'DEBIT',
      reason: 'PURCHASE',
      description: `Purchase: Order #${order.id.slice(0, 8)}`,
      orderId: order.id,
    });

    // Update stock
    for (const item of cartItems) {
      await tx.book.update({
        where: { id: item.bookId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    // Clear cart items
    await tx.cartItem.deleteMany({
      where: { id: { in: cartItemIds } },
    });

    return order;
  });
}

export async function refundOrder(orderId: string, adminId: string) {
  return prisma.$transaction(async (tx) => {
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

    if (order.status === 'REFUNDED') {
      throw Object.assign(new Error('Order already refunded'), { statusCode: 400 });
    }

    if (order.status !== 'PURCHASED' && order.status !== 'SHIPPED') {
      throw Object.assign(new Error('Only purchased or shipped orders can be refunded'), { statusCode: 400 });
    }

    if (!order.user.wallet) {
      throw Object.assign(new Error('User wallet not found'), { statusCode: 404 });
    }

    // Update order status
    await tx.order.update({
      where: { id: orderId },
      data: { status: 'REFUNDED' },
    });

    // Credit wallet back
    await createWalletTransaction(tx, {
      walletId: order.user.wallet.id,
      amount: order.total,
      type: 'CREDIT',
      reason: 'REFUND',
      description: `Refund for Order #${order.id.slice(0, 8)}`,
      orderId: order.id,
    });

    // Restore stock
    for (const item of order.items) {
      await tx.book.update({
        where: { id: item.bookId },
        data: { stock: { increment: item.quantity } },
      });
    }

    return { success: true, refundedAmount: order.total };
  });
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
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw Object.assign(new Error('Order not found'), { statusCode: 404 });
  }

  return prisma.order.update({
    where: { id: orderId },
    data: { status },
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
