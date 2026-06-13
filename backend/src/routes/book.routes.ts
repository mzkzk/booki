import { Router } from 'express';
import {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  getShopStats,
} from '../controllers/book.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createBookSchema, updateBookSchema } from '../middleware/validators';

const router = Router();

// Public routes
router.get('/stats', getShopStats);
router.get('/', getBooks);
router.get('/:id', getBookById);

// Admin only
router.post('/', authenticate, authorize('ADMIN'), validate(createBookSchema), createBook);
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateBookSchema), updateBook);
router.delete('/:id', authenticate, authorize('ADMIN'), deleteBook);

export default router;
