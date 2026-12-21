import { Router } from 'express';
import {
  placeOrder,
  getMyOrders,
  getOrders,
  refund,
  updateStatus,
  closeReview,
  reopenReview,
  adminCreateOrder,
  adminGetUserCart,
} from '../controllers/order.controller';
import { authenticate, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createOrderSchema, updateOrderStatusSchema } from '../middleware/validators';

const router = Router();

router.use(authenticate);

// Customer routes
router.post('/', validate(createOrderSchema), placeOrder);
router.get('/my', getMyOrders);

// Staff routes (ADMIN or EMPLOYEE with manage_orders permission)
router.get('/', requirePermission('manage_orders'), getOrders);
router.get('/all', requirePermission('manage_orders'), getOrders);
router.post('/:id/refund', requirePermission('manage_orders'), refund);
router.put('/:id/status', requirePermission('manage_orders'), validate(updateOrderStatusSchema), updateStatus);
router.post('/:id/review/close', requirePermission('manage_orders'), closeReview);
router.post('/:id/review/reopen', requirePermission('manage_orders'), reopenReview);
router.post('/admin-create', requirePermission('manage_orders'), adminCreateOrder);
router.get('/admin/user/:userId/cart', requirePermission('manage_orders'), adminGetUserCart);

export default router;
