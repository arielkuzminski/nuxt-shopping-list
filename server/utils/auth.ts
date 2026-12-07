import { createHmac, timingSafeEqual } from 'node:crypto';
import type { H3Event } from 'h3';

export const SESSION_COOKIE = 'list_session';
// Chrome caps cookie lifetime at 400 days; the cookie is refreshed on every visit.
const SESSION_MAX_AGE = 60 * 60 * 24 * 400;

function secrets() {
  const config = useRuntimeConfig();
  return {
    password: String(config.listPassword || '').trim().toLowerCase(),
    mcpToken: String(config.mcpToken || ''),
    sessionSecret: String(config.sessionSecret || ''),
  };
}

function sessionValue(): string | null {
  const { password, sessionSecret } = secrets();
  if (!password || !sessionSecret) return null;
  return createHmac('sha256', sessionSecret).update(`list:${password}`).digest('hex');
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkPassword(input: unknown): boolean {
  const { password } = secrets();
  if (!password || typeof input !== 'string') return false;
  return safeEqual(input.trim().toLowerCase(), password);
}

export function setSession(event: H3Event) {
  const value = sessionValue();
  if (!value) return;
  setCookie(event, SESSION_COOKIE, value, {
    httpOnly: true,
    secure: !import.meta.dev,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export function hasSession(event: H3Event): boolean {
  const expected = sessionValue();
  const actual = getCookie(event, SESSION_COOKIE);
  return !!expected && !!actual && safeEqual(actual, expected);
}

export function checkMcpToken(token: string | undefined | null): boolean {
  const { mcpToken } = secrets();
  return !!mcpToken && !!token && safeEqual(token, mcpToken);
}
