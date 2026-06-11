import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  await prisma.$executeRawUnsafe(`UPDATE "orders" SET status = 'PENDING' WHERE status = 'COMPLETED'`);
  console.log("Updated orders");
}
main().finally(() => prisma.$disconnect());
