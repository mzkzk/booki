import { Request, Response, NextFunction } from 'express';
import { getAllUsers, updateUserStatus, updateUser, deleteUser, createUser } from '../services/user.service';

export async function getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const search = req.query.search as string;
    const users = await getAllUsers(search);
    res.json(users);
  } catch (error) {
    next(error);
  }
}

export async function addUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, password, role } = req.body;
    const user = await createUser({ name, email, password, role });
    res.status(201).json(user);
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
