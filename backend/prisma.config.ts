import path from 'path';
import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

// Load root .env and backend/.env (mirrors src/config/env.ts)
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

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: normalizeDatabaseUrl(process.env.DATABASE_URL || ''),
  },
});
