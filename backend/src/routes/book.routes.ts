import { Router } from 'express';
import {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  updateBookAvailability,
  deleteBook,
  getShopStats,
} from '../controllers/book.controller';
import { authenticate, optionalAuth, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createBookSchema,
  updateBookSchema,
  updateBookAvailabilitySchema,
} from '../middleware/validators';

const router = Router();

// Public routes (optionalAuth lets staff with manage_books see unavailable books)
router.get('/stats', optionalAuth, getShopStats);
router.get('/', optionalAuth, getBooks);
router.get('/:id', optionalAuth, getBookById);

// Staff with manage_books permission (ADMIN always allowed)
router.post('/', authenticate, requirePermission('manage_books'), validate(createBookSchema), createBook);
router.put('/:id', authenticate, requirePermission('manage_books'), validate(updateBookSchema), updateBook);
router.patch(
  '/:id/availability',
  authenticate,
  requirePermission('manage_books'),
  validate(updateBookAvailabilitySchema),
  updateBookAvailability
);
router.delete('/:id', authenticate, requirePermission('manage_books'), deleteBook);

export default router;
