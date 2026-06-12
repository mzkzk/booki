import { Router } from 'express';
import {
  placeOrder,
  getMyOrders,
  getOrders,
  refund,
  updateStatus,
  adminCreateOrder,
  adminGetUserCart,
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
router.put('/:id/status', authorize('ADMIN'), updateStatus);
router.post('/admin-create', authorize('ADMIN'), adminCreateOrder);
router.get('/admin/user/:userId/cart', authorize('ADMIN'), adminGetUserCart);

export default router;
