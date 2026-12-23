import { Response, NextFunction } from 'express';
import { getAllUsers, updateUserStatus, updateUser, deleteUser, createUser } from '../services/user.service';
import { AuthenticatedRequest } from '../middleware/auth';
import { ALL_PERMISSIONS } from '../config/database';

export async function getUsers(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const search = req.query.search as string | undefined;
    const role = req.query.role as string | undefined;
    const status = req.query.status as string | undefined;
    const users = await getAllUsers(search, role, status);
    res.json(users);
  } catch (error) {
    next(error);
  }
}

export async function getAvailablePermissions(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ permissions: ALL_PERMISSIONS });
}

export async function addUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, password, role, permissions } = req.body;
    // Only ADMIN can create ADMIN or EMPLOYEE accounts
    if ((role === 'ADMIN' || role === 'EMPLOYEE') && req.user?.role !== 'ADMIN') {
      res.status(403).json({ error: 'Only admins can create staff or admin accounts' });
      return;
    }
    const user = await createUser({ name, email, password, role, permissions }, req.user?.userId);
    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
}

export async function toggleUserStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const { isActive } = req.body;
    const user = await updateUserStatus(id, isActive);
    res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function editUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const { name, email, password, role, permissions } = req.body;
    // Allow users to update their own password (without role/permission escalation)
    const user = await updateUser(
      id,
      { name, email, password, role, permissions },
      req.user?.role,
      req.user?.userId
    );
    res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function removeUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    await deleteUser(id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}
