export const USER_ACCENT_PREFIX = 'userAccentColor:';
export const LEGACY_USER_ACCENT_KEY = 'userAccentColor';
export const GUEST_ACCENT_KEY = `${USER_ACCENT_PREFIX}guest`;
export const DEFAULT_STORE_COLOR = '#7c3aed';

export function isValidHex(hex: unknown): hex is string {
  return typeof hex === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim());
}

export function getAccentStorageKey(userId?: string | null): string {
  const normalized = typeof userId === 'string' ? userId.trim() : '';
  return normalized ? `${USER_ACCENT_PREFIX}${normalized}` : GUEST_ACCENT_KEY;
}

export function resolveActiveAccentColor(
  userAccent: string | null | undefined,
  storeThemeColor: string | null | undefined,
  fallback: string = DEFAULT_STORE_COLOR
): string {
  if (isValidHex(userAccent)) return userAccent.trim();
  if (isValidHex(storeThemeColor)) return storeThemeColor.trim();
  return fallback;
}

export function clearLegacyGlobalAccent(storage: Pick<Storage, 'removeItem'>): void {
  try {
    storage.removeItem(LEGACY_USER_ACCENT_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function readStoredUserAccent(
  storage: Pick<Storage, 'getItem'>,
  userId?: string | null
): string | null {
  try {
    const raw = storage.getItem(getAccentStorageKey(userId));
    return isValidHex(raw) ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function writeStoredUserAccent(
  storage: Pick<Storage, 'setItem' | 'removeItem'>,
  userId: string | null | undefined,
  hex: string | null
): string | null {
  const key = getAccentStorageKey(userId);
  const cleaned = typeof hex === 'string' ? hex.trim() : null;
  try {
    if (cleaned && isValidHex(cleaned)) {
      storage.setItem(key, cleaned);
      return cleaned;
    }
    storage.removeItem(key);
    return null;
  } catch {
    return cleaned && isValidHex(cleaned) ? cleaned : null;
  }
}
