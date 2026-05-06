import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@booki.com' },
    update: {},
    create: {
      email: 'admin@booki.com',
      password: adminPassword,
      name: 'Admin User',
      role: Role.ADMIN,
    },
  });

  // Create admin wallet with starting balance
  await prisma.wallet.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      balance: 100000, // $1000.00
    },
  });

  // Create sample customer
  const customerPassword = await bcrypt.hash('cust123', 12);
  const customer = await prisma.user.upsert({
    where: { email: 'customer@booki.com' },
    update: {},
    create: {
      email: 'customer@booki.com',
      password: customerPassword,
      name: 'John Customer',
      role: Role.CUSTOMER,
    },
  });

  await prisma.wallet.upsert({
    where: { userId: customer.id },
    update: {},
    create: {
      userId: customer.id,
      balance: 5000, // $50.00
    },
  });

  // Create sample books
  const books = [
    {
      title: 'The Great Gatsby',
      author: 'F. Scott Fitzgerald',
      isbn: '978-0743273565',
      price: 1299,
      stock: 50,
      description: 'A classic American novel set in the Jazz Age.',
    },
    {
      title: 'To Kill a Mockingbird',
      author: 'Harper Lee',
      isbn: '978-0061120084',
      price: 1499,
      stock: 30,
      description: 'A gripping tale of racial injustice and childhood innocence.',
    },
    {
      title: '1984',
      author: 'George Orwell',
      isbn: '978-0451524935',
      price: 1099,
      stock: 100,
      description: 'A dystopian social science fiction novel.',
    },
    {
      title: 'Pride and Prejudice',
      author: 'Jane Austen',
      isbn: '978-0141439518',
      price: 999,
      stock: 45,
      description: 'A romantic novel of manners.',
    },
    {
      title: 'The Catcher in the Rye',
      author: 'J.D. Salinger',
      isbn: '978-0316769488',
      price: 1199,
      stock: 25,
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

  console.log('✅ Seeding complete!');
  console.log('   Admin: admin@booki.com / admin123');
  console.log('   Customer: customer@booki.com / cust123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
