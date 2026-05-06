import { Router } from 'express';
import { redeem, generateCodes, listCodes } from '../controllers/redeem.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { redeemCodeSchema, generateCodesSchema } from '../middleware/validators';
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
router.get('/codes', authorize('ADMIN'), listCodes);
router.post('/codes', authorize('ADMIN'), validate(generateCodesSchema), generateCodes);

export default router;
