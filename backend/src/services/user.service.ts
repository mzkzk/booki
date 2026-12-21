import bcrypt from 'bcryptjs';
import { prisma, ALL_PERMISSIONS } from '../config/database';

export async function getAllUsers(search?: string, role?: string, status?: string) {
  const where: any = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (role && role !== 'all') {
    where.role = role;
  }
  if (status === 'active') {
    where.isActive = true;
  } else if (status === 'inactive') {
    where.isActive = false;
  }

  const users = await prisma.user.findMany({
    where: Object.keys(where).length > 0 ? where : undefined,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      permissions: true,
      managedById: true,
      createdAt: true,
      wallet: {
        select: { balance: true },
      },
      orders: {
        select: { total: true, status: true },
      },
      _count: {
        select: { orders: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return users.map(({ orders, ...user }) => ({
    ...user,
    totalSpent: orders
      .filter((o) => o.status !== 'CANCELLED' && o.status !== 'REFUNDED')
      .reduce((sum, o) => sum + o.total, 0),
  }));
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

export async function createUser(
  data: {
    name: string;
    email: string;
    password?: string;
    role?: 'CUSTOMER' | 'EMPLOYEE' | 'ADMIN';
    permissions?: string[];
  },
  actorId?: string
) {
  const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingUser) {
    throw Object.assign(new Error('Email already exists'), { statusCode: 409 });
  }

  const role = data.role || 'CUSTOMER';
  const hashedPassword = data.password ? await bcrypt.hash(data.password, 12) : '';
  const permissions =
    role === 'ADMIN'
      ? [...ALL_PERMISSIONS]
      : role === 'EMPLOYEE'
        ? (data.permissions || []).filter((p) => (ALL_PERMISSIONS as readonly string[]).includes(p))
        : [];

  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role,
      permissions,
      managedById: role === 'EMPLOYEE' ? (actorId || null) : null,
      wallet: {
        create: {
          balance: 0,
        },
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      permissions: true,
      managedById: true,
      isActive: true,
      createdAt: true,
    },
  });
}

export async function updateUser(
  userId: string,
  data: {
    name?: string;
    email?: string;
    password?: string;
    role?: 'CUSTOMER' | 'EMPLOYEE' | 'ADMIN';
    permissions?: string[];
  },
  actorRole?: string,
  actorId?: string
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw Object.assign(new Error('User not found'), { statusCode: 404 });
  }

  // Only admins can edit admins or change roles/permissions
  if (user.role === 'ADMIN' && actorRole !== 'ADMIN') {
    throw Object.assign(new Error('Only admins can update admin accounts'), { statusCode: 403 });
  }

  const updateData: any = {};
  if (data.name) updateData.name = data.name;
  if (data.email) updateData.email = data.email;
  if (data.password) updateData.password = await bcrypt.hash(data.password, 12);

  if (actorRole === 'ADMIN') {
    if (data.role) {
      updateData.role = data.role;
      if (data.role === 'ADMIN') {
        updateData.permissions = [...ALL_PERMISSIONS];
        updateData.managedById = null;
      } else if (data.role === 'CUSTOMER') {
        updateData.permissions = [];
        updateData.managedById = null;
      } else if (data.role === 'EMPLOYEE') {
        updateData.managedById = user.managedById || actorId || null;
      }
    }
    if (Array.isArray(data.permissions)) {
      const targetRole = data.role || user.role;
      updateData.permissions =
        targetRole === 'ADMIN'
          ? [...ALL_PERMISSIONS]
          : targetRole === 'EMPLOYEE'
            ? data.permissions.filter((p) => (ALL_PERMISSIONS as readonly string[]).includes(p))
            : [];
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      permissions: true,
      managedById: true,
      isActive: true,
    },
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
