export const APP_EVENTS = {
  NOTIFICATIONS_UPDATED: 'booki:notifications-updated',
} as const;

export type AppEventName = (typeof APP_EVENTS)[keyof typeof APP_EVENTS];

export function emitAppEvent(event: AppEventName): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(event));
  }
}

export function onAppEvent(event: AppEventName, handler: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const listener = () => handler();
  window.addEventListener(event, listener);
  return () => window.removeEventListener(event, listener);
}
