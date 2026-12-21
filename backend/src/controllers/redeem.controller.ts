import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { redeemCode, generateRedeemCodes, getRedeemCodes, getFilteredRedeemCodes, updateRedeemCode, deleteRedeemCode } from '../services/redeem.service';

export async function redeem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { code } = req.body;
    const result = await redeemCode(req.user!.userId, code);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function adminRedeem(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { code, targetUserId } = req.body;
    const result = await redeemCode(targetUserId, code);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function generateCodes(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { count, amount, expiresAt } = req.body;
    const result = await generateRedeemCodes(
      count,
      amount,
      expiresAt ? new Date(expiresAt) : undefined
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listCodes(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const codes = await getRedeemCodes();
    res.json(codes);
  } catch (error) {
    next(error);
  }
}

export async function filterCodes(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status, period, search } = req.query;
    const codes = await getFilteredRedeemCodes({
      status: status as string | undefined,
      period: period as string | undefined,
      search: search as string | undefined,
    });
    res.json(codes);
  } catch (error) {
    next(error);
  }
}

export async function updateCode(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const { amount, expiresAt } = req.body;
    const updated = await updateRedeemCode(id, {
      ...(amount !== undefined ? { amount } : {}),
      ...(expiresAt !== undefined ? { expiresAt: expiresAt ? new Date(expiresAt) : null } : {}),
    });
    res.json(updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteCode(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const result = await deleteRedeemCode(id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
