import { Router } from 'express';
import { redeem, generateCodes, listCodes, adminRedeem, filterCodes, updateCode, deleteCode } from '../controllers/redeem.controller';
import { authenticate, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { redeemCodeSchema, generateCodesSchema, adminRedeemSchema, updateCodeSchema } from '../middleware/validators';
import rateLimit from 'express-rate-limit';

const router = Router();

// Rate limit redeem endpoint to prevent brute force
const redeemLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  message: { error: 'Too many redeem attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(authenticate);

router.post('/redeem', redeemLimiter, validate(redeemCodeSchema), redeem);

// Staff routes with manage_codes permission
router.post('/admin-redeem', requirePermission('manage_codes'), validate(adminRedeemSchema), adminRedeem);
router.get('/codes', requirePermission('manage_codes'), listCodes);
router.get('/codes/filter', requirePermission('manage_codes'), filterCodes);
router.post('/codes', requirePermission('manage_codes'), validate(generateCodesSchema), generateCodes);
router.put('/codes/:id', requirePermission('manage_codes'), validate(updateCodeSchema), updateCode);
router.delete('/codes/:id', requirePermission('manage_codes'), deleteCode);

export default router;
