import { Router } from 'express';
import {
  getMyWallet,
  adminRecharge,
  getAllWallets,
  getWalletByUserId,
} from '../controllers/wallet.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { adminRechargeSchema } from '../middleware/validators';

const router = Router();

router.use(authenticate);

router.get('/me', getMyWallet);

// Admin routes
router.get('/all', authorize('ADMIN'), getAllWallets);
router.get('/user/:userId', authorize('ADMIN'), getWalletByUserId);
router.post('/admin-recharge', authorize('ADMIN'), validate(adminRechargeSchema), adminRecharge);

export default router;
