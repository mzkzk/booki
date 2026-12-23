import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STORE_COLOR,
  GUEST_ACCENT_KEY,
  LEGACY_USER_ACCENT_KEY,
  clearLegacyGlobalAccent,
  getAccentStorageKey,
  isValidHex,
  readStoredUserAccent,
  resolveActiveAccentColor,
  writeStoredUserAccent,
} from '../frontend/src/lib/accentColor';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}

test('scopes storage keys separately per user and guest', () => {
  assert.equal(getAccentStorageKey('user-1'), 'userAccentColor:user-1');
  assert.equal(getAccentStorageKey('user-2'), 'userAccentColor:user-2');
  assert.equal(getAccentStorageKey(null), GUEST_ACCENT_KEY);
  assert.equal(getAccentStorageKey(undefined), GUEST_ACCENT_KEY);
  assert.equal(getAccentStorageKey('   '), GUEST_ACCENT_KEY);
});

test('changing one user accent never affects another user, admin, or guest', () => {
  const storage = createMemoryStorage();

  writeStoredUserAccent(storage, 'user-a', '#059669');
  writeStoredUserAccent(storage, 'user-b', '#e11d48');
  writeStoredUserAccent(storage, null, '#2563eb');

  assert.equal(readStoredUserAccent(storage, 'user-a'), '#059669');
  assert.equal(readStoredUserAccent(storage, 'user-b'), '#e11d48');
  assert.equal(readStoredUserAccent(storage, 'admin-1'), null);
  assert.equal(readStoredUserAccent(storage, null), '#2563eb');

  // Resetting user-a only clears user-a
  writeStoredUserAccent(storage, 'user-a', null);
  assert.equal(readStoredUserAccent(storage, 'user-a'), null);
  assert.equal(readStoredUserAccent(storage, 'user-b'), '#e11d48');
  assert.equal(readStoredUserAccent(storage, null), '#2563eb');
});

test('resolves active color with user override > store default > fallback', () => {
  assert.equal(resolveActiveAccentColor('#059669', '#2563eb'), '#059669');
  assert.equal(resolveActiveAccentColor(null, '#2563eb'), '#2563eb');
  assert.equal(resolveActiveAccentColor('not-a-hex', '#2563eb'), '#2563eb');
  assert.equal(resolveActiveAccentColor(null, ''), DEFAULT_STORE_COLOR);
});

test('clears legacy global accent key so it cannot bleed across users', () => {
  const storage = createMemoryStorage({ [LEGACY_USER_ACCENT_KEY]: '#d97706' });
  clearLegacyGlobalAccent(storage);
  assert.equal(storage.getItem(LEGACY_USER_ACCENT_KEY), null);
});

test('validates 3-digit and 6-digit hex codes', () => {
  assert.equal(isValidHex('#fff'), true);
  assert.equal(isValidHex('#7C3AED'), true);
  assert.equal(isValidHex('#12'), false);
  assert.equal(isValidHex('red'), false);
  assert.equal(isValidHex(null), false);
});
