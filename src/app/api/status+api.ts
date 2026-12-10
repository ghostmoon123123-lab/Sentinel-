import { ASSISTANT_MODEL } from '@/server/assistant';
import { json } from '@/server/util';

/** Reports which optional integrations are configured — booleans only, never keys. */
export function GET() {
  const assistant = Boolean(process.env.ANTHROPIC_API_KEY);
  return json({
    ok: true,
    integrations: {
      assistant,
      hibp: Boolean(process.env.HIBP_API_KEY),
      safeBrowsing: Boolean(process.env.GOOGLE_SAFE_BROWSING_API_KEY),
    },
    assistantModel: assistant ? ASSISTANT_MODEL : undefined,
  });
}
