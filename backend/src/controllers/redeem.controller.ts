import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { redeemCode, generateRedeemCodes, getRedeemCodes } from '../services/redeem.service';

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

export async function generateCodes(
  _req: AuthenticatedRequest,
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
