import path from 'path';
import dotenv from 'dotenv';
import { PrismaClient, Role } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config();

function normalizeDatabaseUrl(url: string): string {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.endsWith('.render.com') && !parsed.searchParams.has('sslmode')) {
      parsed.searchParams.set('sslmode', 'verify-full');
      return parsed.toString();
    }
  } catch {
    return url;
  }
  return url;
}

const adapter = new PrismaPg({ connectionString: normalizeDatabaseUrl(process.env.DATABASE_URL || '') });
const prisma = new PrismaClient({ adapter });

const ALL_PERMISSIONS = [
  'manage_books',
  'manage_orders',
  'manage_codes',
  'manage_wallets',
  'view_reports',
  'manage_settings',
  'export_data',
  'manage_users',
];

async function main() {
  console.log('Seeding PostgreSQL database...');

  // Seed admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@booki.com' },
    update: {},
    create: {
      email: 'admin@booki.com',
      password: adminPassword,
      name: 'Admin User',
      role: Role.ADMIN,
      isActive: true,
      permissions: ALL_PERMISSIONS,
    },
  });

  await prisma.wallet.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      balance: 100000,
    },
  });

  // Seed employee user under admin
  const employeePassword = await bcrypt.hash('emp123', 12);
  const employee = await prisma.user.upsert({
    where: { email: 'employee@booki.com' },
    update: {},
    create: {
      email: 'employee@booki.com',
      password: employeePassword,
      name: 'Sara Staff',
      role: Role.EMPLOYEE,
      isActive: true,
      permissions: ['manage_books', 'manage_orders', 'view_reports', 'export_data'],
      managedById: admin.id,
    },
  });

  await prisma.wallet.upsert({
    where: { userId: employee.id },
    update: {},
    create: {
      userId: employee.id,
      balance: 0,
    },
  });

  // Seed sample customer
  const customerPassword = await bcrypt.hash('cust123', 12);
  const customer = await prisma.user.upsert({
    where: { email: 'customer@booki.com' },
    update: {},
    create: {
      email: 'customer@booki.com',
      password: customerPassword,
      name: 'John Customer',
      role: Role.CUSTOMER,
      isActive: true,
      permissions: [],
    },
  });

  await prisma.wallet.upsert({
    where: { userId: customer.id },
    update: {},
    create: {
      userId: customer.id,
      balance: 15000,
    },
  });

  // Seed initial catalog books
  const books = [
    {
      title: 'The Great Gatsby',
      author: 'F. Scott Fitzgerald',
      isbn: '978-0743273565',
      price: 1299,
      stock: 50,
      isAvailable: true,
      section: 'Literature',
      category: 'Classic',
      description: 'A classic American novel set in the Jazz Age.',
    },
    {
      title: 'To Kill a Mockingbird',
      author: 'Harper Lee',
      isbn: '978-0061120084',
      price: 1499,
      stock: 30,
      isAvailable: true,
      section: 'Literature',
      category: 'Novel',
      description: 'A gripping tale of racial injustice and childhood innocence.',
    },
    {
      title: '1984',
      author: 'George Orwell',
      isbn: '978-0451524935',
      price: 1099,
      stock: 100,
      isAvailable: true,
      section: 'Fiction',
      category: 'Dystopian',
      description: 'A dystopian social science fiction novel.',
    },
    {
      title: 'Pride and Prejudice',
      author: 'Jane Austen',
      isbn: '978-0141439518',
      price: 999,
      stock: 45,
      isAvailable: true,
      section: 'Literature',
      category: 'Romance',
      description: 'A romantic novel of manners.',
    },
    {
      title: 'The Catcher in the Rye',
      author: 'J.D. Salinger',
      isbn: '978-0316769488',
      price: 1199,
      stock: 25,
      isAvailable: false,
      section: 'Fiction',
      category: 'Classic',
      description: 'A story about teenage angst and alienation.',
    },
  ];

  for (const book of books) {
    await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: {},
      create: book,
    });
  }

  // Seed default store settings (never overwrites existing values)
  const defaultSettings: Record<string, string> = {
    storeName: 'Booki',
    storeEmail: 'support@bookstore.com',
    storePhone: '+218 91 234 5678',
    currency: 'LYD',
    timezone: 'Africa/Tripoli',
    storeActive: 'true',
    newOrders: 'true',
    showProducts: 'true',
    reviewOrders: 'true',
    maintenanceMode: 'false',
    themeColor: '#7c3aed',
    themeMode: 'dark',
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.setting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  console.log('Seeding complete!');
  console.log('  Admin:    admin@booki.com / admin123');
  console.log('  Employee: employee@booki.com / emp123');
  console.log('  Customer: customer@booki.com / cust123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
