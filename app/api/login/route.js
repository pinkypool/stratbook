import { NextResponse } from 'next/server';
import { COOKIE, NICK_COOKIE, makeToken, safeEqual } from '@/lib/auth';

export async function POST(req) {
  const secret = process.env.TEAM_PASSWORD;
  if (!secret) return NextResponse.json({ error: 'TEAM_PASSWORD не задан на сервере' }, { status: 500 });
  const body = await req.json().catch(() => ({}));
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const nick = typeof body.nick === 'string' ? body.nick.trim().slice(0, 32) : '';
  if (!safeEqual(code, secret)) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'Неверный код команды' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  const opts = { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 90 };
  res.cookies.set(COOKIE, await makeToken(secret), opts);
  res.cookies.set(NICK_COOKIE, encodeURIComponent(nick || 'player'), { ...opts, httpOnly: false });
  return res;
}
