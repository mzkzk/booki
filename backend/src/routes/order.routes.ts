import { Router } from 'express';
import {
  placeOrder,
  getMyOrders,
  getOrders,
  refund,
} from '../controllers/order.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createOrderSchema } from '../middleware/validators';

const router = Router();

router.use(authenticate);

router.post('/', validate(createOrderSchema), placeOrder);
router.get('/my', getMyOrders);
router.get('/', authorize('ADMIN'), getOrders);
router.post('/:id/refund', authorize('ADMIN'), refund);

export default router;
