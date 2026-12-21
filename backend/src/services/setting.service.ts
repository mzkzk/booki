import { prisma } from '../config/database';

export async function getAllSettings(): Promise<Record<string, string>> {
  const settings = await prisma.setting.findMany();
  const result: Record<string, string> = {};
  settings.forEach((s: { key: string; value: string }) => { result[s.key] = s.value; });
  return result;
}

export async function upsertSettings(data: Record<string, string>): Promise<Record<string, string>> {
  const entries = Object.entries(data);
  for (const [key, value] of entries) {
    await prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }
  return getAllSettings();
}
