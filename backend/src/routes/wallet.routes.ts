import { Router } from 'express';
import {
  getMyWallet,
  adminRecharge,
  getAllWallets,
} from '../controllers/wallet.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { adminRechargeSchema } from '../middleware/validators';

const router = Router();

router.use(authenticate);

router.get('/me', getMyWallet);

// Admin routes
router.get('/all', authorize('ADMIN'), getAllWallets);
router.post('/admin-recharge', authorize('ADMIN'), validate(adminRechargeSchema), adminRecharge);

export default router;
