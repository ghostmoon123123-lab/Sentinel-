const DAY = 24 * 60 * 60 * 1000;

export function nowIso() {
  return new Date().toISOString();
}

export function daysSince(iso?: string): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.floor((Date.now() - t) / DAY);
}

export function addDays(iso: string, days: number) {
  return new Date(Date.parse(iso) + days * DAY).toISOString();
}

export function relativeTime(iso?: string): string {
  if (!iso) return 'Never';
  const diff = Date.now() - Date.parse(iso);
  if (Number.isNaN(diff)) return 'Unknown';
  const future = diff < 0;
  const abs = Math.abs(diff);
  const mins = Math.round(abs / 60000);
  let out: string;
  if (mins < 1) return 'Just now';
  if (mins < 60) out = `${mins} min`;
  else if (mins < 60 * 24) out = `${Math.round(mins / 60)} h`;
  else if (abs < 30 * DAY) {
    const d = Math.round(abs / DAY);
    out = `${d} day${d === 1 ? '' : 's'}`;
  } else if (abs < 365 * DAY) {
    const m = Math.round(abs / (30 * DAY));
    out = `${m} month${m === 1 ? '' : 's'}`;
  } else {
    const y = Math.round(abs / (365 * DAY));
    out = `${y} year${y === 1 ? '' : 's'}`;
  }
  return future ? `In ${out}` : `${out} ago`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function shortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function dayKey(iso: string) {
  return iso.slice(0, 10);
}
