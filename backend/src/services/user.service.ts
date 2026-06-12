import bcrypt from 'bcrypt';
import { prisma } from '../config/database';

export async function getAllUsers(search?: string) {
  return prisma.user.findMany({
    where: search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : undefined,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      wallet: {
        select: { balance: true }
      },
      _count: {
        select: { orders: true }
      }
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateUserStatus(userId: string, isActive: boolean) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw Object.assign(new Error('User not found'), { statusCode: 404 });
  }
  
  if (user.role === 'ADMIN') {
    throw Object.assign(new Error('Cannot deactivate another ADMIN'), { statusCode: 403 });
  }

  return prisma.user.update({
    where: { id: userId },
    data: { isActive },
    select: { id: true, isActive: true },
  });
}

export async function createUser(data: { name: string; email: string; password?: string; role?: 'CUSTOMER' | 'ADMIN' }) {
  const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingUser) {
    throw Object.assign(new Error('Email already exists'), { statusCode: 409 });
  }

  const hashedPassword = data.password ? await bcrypt.hash(data.password, 12) : '';

  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role: data.role || 'CUSTOMER',
      wallet: {
        create: {
          balance: 0
        }
      }
    },
    select: { id: true, name: true, email: true, role: true }
  });
}

export async function updateUser(userId: string, data: { name?: string; email?: string; password?: string }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw Object.assign(new Error('User not found'), { statusCode: 404 });
  }

  const updateData: any = {};
  if (data.name) updateData.name = data.name;
  if (data.email) updateData.email = data.email;
  if (data.password) updateData.password = await bcrypt.hash(data.password, 12);

  return prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: { id: true, name: true, email: true },
  });
}

export async function deleteUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw Object.assign(new Error('User not found'), { statusCode: 404 });
  }

  if (user.role === 'ADMIN') {
    throw Object.assign(new Error('Cannot delete an ADMIN user'), { statusCode: 403 });
  }

  return prisma.user.delete({
    where: { id: userId },
  });
}
