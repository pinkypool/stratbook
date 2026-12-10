import { NextResponse } from 'next/server';
import { db, requireTeam, cleanLineup } from '@/lib/db';

export async function POST(req) {
  const who = await requireTeam();
  if (!who) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const row = cleanLineup(await req.json().catch(() => ({})));
  if (!row.map) return NextResponse.json({ error: 'Не указана карта' }, { status: 400 });
  const { data, error } = await db().from('lineups').insert({ ...row, author: who.nick }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
