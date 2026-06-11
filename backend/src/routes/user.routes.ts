import { Router } from 'express';
import { getUsers, toggleUserStatus, editUser, removeUser } from '../controllers/user.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/', getUsers);
router.put('/:id/status', toggleUserStatus);
router.put('/:id', editUser);
router.delete('/:id', removeUser);

export default router;
