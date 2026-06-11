import { Request, Response, NextFunction } from 'express';
import { getAllUsers, updateUserStatus, updateUser, deleteUser } from '../services/user.service';

export async function getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const search = req.query.search as string;
    const users = await getAllUsers(search);
    res.json(users);
  } catch (error) {
    next(error);
  }
}

export async function toggleUserStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
    const user = await updateUserStatus(id, isActive);
    res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function editUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const { name, email, password } = req.body;
    const user = await updateUser(id, { name, email, password });
    res.json(user);
  } catch (error) {
    next(error);
  }
}

export async function removeUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    await deleteUser(id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}
