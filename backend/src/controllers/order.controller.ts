import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  createOrder,
  refundOrder,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  closeOrderReview,
  reopenOrderReview,
  getUserCart,
} from '../services/order.service';

export async function placeOrder(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { cartItemIds } = req.body;
    const order = await createOrder(req.user!.userId, cartItemIds);
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
}

export async function getMyOrders(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const orders = await getUserOrders(req.user!.userId);
    res.json(orders);
  } catch (error) {
    next(error);
  }
}

export async function getOrders(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const orders = await getAllOrders();
    res.json(orders);
  } catch (error) {
    next(error);
  }
}

export async function refund(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await refundOrder(req.params.id as string, req.user!.userId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status } = req.body;
    const order = await updateOrderStatus(req.params.id as string, status);
    res.json(order);
  } catch (error) {
    next(error);
  }
}

export async function closeReview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const order = await closeOrderReview(req.params.id as string);
    res.json(order);
  } catch (error) {
    next(error);
  }
}

export async function reopenReview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const order = await reopenOrderReview(req.params.id as string);
    res.json(order);
  } catch (error) {
    next(error);
  }
}

export async function adminCreateOrder(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId, cartItemIds } = req.body;
    const order = await createOrder(userId, cartItemIds);
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
}

export async function adminGetUserCart(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.params.userId as string;
    const cartItems = await getUserCart(userId);
    res.json(cartItems);
  } catch (error) {
    next(error);
  }
}
