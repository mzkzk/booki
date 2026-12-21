import { Router } from 'express';
import { getUsers, getAvailablePermissions, toggleUserStatus, editUser, removeUser, addUser } from '../controllers/user.controller';
import { authenticate, authorize, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { adminCreateUserSchema, adminUpdateUserSchema } from '../middleware/validators';

const router = Router();

router.use(authenticate);

router.get('/permissions', requirePermission('manage_users'), getAvailablePermissions);
router.get('/', requirePermission('manage_users'), getUsers);
router.post('/', authorize('ADMIN'), validate(adminCreateUserSchema), addUser);
router.put('/:id/status', authorize('ADMIN'), toggleUserStatus);
router.put('/:id', authorize('ADMIN'), validate(adminUpdateUserSchema), editUser);
router.delete('/:id', authorize('ADMIN'), removeUser);

export default router;
