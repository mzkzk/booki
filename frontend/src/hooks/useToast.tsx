import { useSyncExternalStore, useCallback } from 'react';

export interface Toast {
  id: string;
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive' | 'success';
}

// ── Global toast store ──────────────────────────────────
let toasts: Toast[] = [];
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return toasts;
}

function addToast(t: Omit<Toast, 'id'>) {
  const id = Math.random().toString(36).substring(2, 9);
  toasts = [...toasts, { id, ...t }];
  emitChange();

  setTimeout(() => {
    dismissToast(id);
  }, 4000);

  return id;
}

function dismissToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  emitChange();
}

// ── Hook ────────────────────────────────────────────────
export function useToast() {
  const currentToasts = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const toast = useCallback((t: Omit<Toast, 'id'>) => addToast(t), []);
  const dismiss = useCallback((id: string) => dismissToast(id), []);

  return { toasts: currentToasts, toast, dismiss };
}
