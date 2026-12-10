// HMAC-токен сессии на Web Crypto (работает и в middleware, и в route handlers)
const enc = new TextEncoder();

export const COOKIE = 'sb_team';
export const NICK_COOKIE = 'sb_nick';

export async function makeToken(secret) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('cs2-stratbook-v1'));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function isAuthed(cookieValue) {
  const secret = process.env.TEAM_PASSWORD;
  if (!secret || !cookieValue) return false;
  return safeEqual(cookieValue, await makeToken(secret));
}
