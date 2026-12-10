/**
 * Minimal logger. In production builds nothing is printed. Callers must never
 * pass personal data (emails, notes, account names) — only event names and
 * error classes. `redact` exists for the rare case an error message might
 * echo user input.
 */
const enabled = typeof __DEV__ !== 'undefined' && __DEV__;

export function redact(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/\b\d{6,}\b/g, '[number]');
}

export const log = {
  info(event: string, meta?: Record<string, string | number | boolean | undefined>) {
    if (enabled) console.log(`[sentinel] ${event}`, meta ?? '');
  },
  warn(event: string, error?: unknown) {
    if (enabled) console.warn(`[sentinel] ${event}`, describeError(error));
  },
};

export function describeError(error: unknown): string {
  if (!error) return '';
  if (error instanceof Error) return redact(`${error.name}: ${error.message}`);
  return redact(String(error));
}
