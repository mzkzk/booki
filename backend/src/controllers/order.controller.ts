import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  createOrder,
  refundOrder,
  getUserOrders,
  getAllOrders,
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
    const result = await refundOrder(req.params.id, req.user!.userId);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
