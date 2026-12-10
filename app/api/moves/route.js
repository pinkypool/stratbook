import { NextResponse } from 'next/server';
import { db, requireTeam, cleanMove } from '@/lib/db';

export async function POST(req) {
  const who = await requireTeam();
  if (!who) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const row = cleanMove(await req.json().catch(() => ({})));
  if (!row.opponent_id) return NextResponse.json({ error: 'Не указан соперник' }, { status: 400 });
  const { data, error } = await db().from('opp_moves').insert({ ...row, author: who.nick }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
