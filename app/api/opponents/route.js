import { NextResponse } from 'next/server';
import { db, requireTeam, cleanOpponent } from '@/lib/db';

export async function POST(req) {
  const who = await requireTeam();
  if (!who) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const row = cleanOpponent(await req.json().catch(() => ({})));
  
  const { data, error } = await db().from('opponents').insert({ ...row, author: who.nick }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
