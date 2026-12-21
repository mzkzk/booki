import { Router } from 'express';
import {
  getMyWallet,
  adminRecharge,
  getAllWallets,
  getWalletByUserId,
} from '../controllers/wallet.controller';
import { authenticate, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { adminRechargeSchema } from '../middleware/validators';

const router = Router();

router.use(authenticate);

router.get('/me', getMyWallet);

// Staff routes with manage_wallets permission
router.get('/all', requirePermission('manage_wallets'), getAllWallets);
router.get('/user/:userId', requirePermission('manage_wallets'), getWalletByUserId);
router.post('/admin-recharge', requirePermission('manage_wallets'), validate(adminRechargeSchema), adminRecharge);

export default router;
