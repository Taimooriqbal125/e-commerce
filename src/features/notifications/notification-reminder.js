export const NOTIFICATION_REMINDER_MS = 7 * 24 * 60 * 60 * 1000;

/** Reminder timing is only a preference; permission always comes from the OS. */
export function createNotificationReminder({ storage, key, now = Date.now }) {
  let memoryUntil = 0;
  return {
    async isDue() {
      const raw = await storage.get(key);
      const saved = Number(raw);
      const until = Math.max(memoryUntil, Number.isFinite(saved) && saved > 0 ? saved : 0);
      return now() >= until;
    },
    async defer() {
      memoryUntil = now() + NOTIFICATION_REMINDER_MS;
      await storage.set(key, String(memoryUntil));
    },
    async clear() {
      memoryUntil = 0;
      await storage.remove(key);
    },
  };
}
