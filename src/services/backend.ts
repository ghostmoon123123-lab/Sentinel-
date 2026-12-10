/**
 * Discovers which optional server-side integrations are configured. The
 * backend reports booleans only — never keys or key fragments.
 */
import { fetchApi } from './http';

export type BackendStatus = {
  ok: boolean;
  integrations: { assistant: boolean; hibp: boolean; safeBrowsing: boolean };
  assistantModel?: string;
};

let cached: { at: number; value: BackendStatus | null } | null = null;

export async function getBackendStatus(force = false): Promise<BackendStatus | null> {
  if (!force && cached && Date.now() - cached.at < 60_000) return cached.value;
  try {
    const value = await fetchApi<BackendStatus>('/api/status', { method: 'GET', timeoutMs: 6000 });
    cached = { at: Date.now(), value: value?.ok ? value : null };
  } catch {
    cached = { at: Date.now(), value: null };
  }
  return cached.value;
}
