import { Router } from 'express';
import { getUsers, toggleUserStatus, editUser, removeUser, addUser } from '../controllers/user.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { adminCreateUserSchema } from '../middleware/validators';

const router = Router();

router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/', getUsers);
router.post('/', validate(adminCreateUserSchema), addUser);
router.put('/:id/status', toggleUserStatus);
router.put('/:id', editUser);
router.delete('/:id', removeUser);

export default router;
