import Anthropic from '@anthropic-ai/sdk';

import { AssistantRefusal, askAssistant, type ChatMessage } from '@/server/assistant';
import { fail, json, rateLimited, readJson, serverLog } from '@/server/util';

const MAX_MESSAGES = 20;
const MAX_CHARS = 4_000;
const MAX_SUMMARY = 12_000;

type Body = { messages?: unknown; summary?: unknown };

function validate(body: Body | null): { messages: ChatMessage[]; summary?: string } | string {
  if (!body || !Array.isArray(body.messages)) return 'messages must be an array.';
  const msgs = body.messages.slice(-MAX_MESSAGES);
  const messages: ChatMessage[] = [];
  for (const m of msgs) {
    if (!m || typeof m !== 'object') return 'Invalid message.';
    const { role, content } = m as { role?: unknown; content?: unknown };
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return 'Invalid message.';
    const text = content.trim().slice(0, MAX_CHARS);
    if (!text) continue;
    messages.push({ role, content: text });
  }
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== 'user') return 'The last message must be from the user.';
  for (let i = 1; i < messages.length; i++) if (messages[i].role === messages[i - 1].role) return 'Messages must alternate between user and assistant.';
  const summary = typeof body.summary === 'string' && body.summary.trim() ? body.summary.slice(0, MAX_SUMMARY) : undefined;
  return { messages, summary };
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return fail(501, 'The assistant is not configured on this server.');
  if (rateLimited(request, 'assistant', 12)) return fail(429, 'You’re sending messages quickly. Try again in a minute.', { 'retry-after': '60' });

  const parsed = validate(await readJson<Body>(request, 120_000));
  if (typeof parsed === 'string') return fail(400, parsed);

  try {
    const result = await askAssistant(parsed.messages, parsed.summary);
    serverLog('assistant.ok', { turns: parsed.messages.length, withSummary: Boolean(parsed.summary), truncated: result.truncated });
    return json(result);
  } catch (error) {
    if (error instanceof AssistantRefusal) {
      return json({ reply: 'I can’t help with that request. I can help you protect your own accounts and devices — for example, securing your email, setting up passkeys, or recognising scams.', model: 'refusal', truncated: false });
    }
    if (error instanceof Anthropic.RateLimitError) return fail(429, 'The assistant is busy. Try again shortly.', { 'retry-after': '30' });
    if (error instanceof Anthropic.AuthenticationError) {
      serverLog('assistant.auth_error');
      return fail(502, 'The assistant is misconfigured on the server.');
    }
    if (error instanceof Anthropic.APIError) {
      serverLog('assistant.api_error', { status: error.status ?? 0 });
      return fail(502, 'The assistant is temporarily unavailable.');
    }
    serverLog('assistant.error');
    return fail(500, 'Something went wrong.');
  }
}
