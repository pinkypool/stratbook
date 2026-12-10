import { NextResponse } from 'next/server';
import { db, requireTeam, cleanMove } from '@/lib/db';

export async function PUT(req, { params }) {
  if (!(await requireTeam())) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const { id } = await params;
  const { opponent_id: _o, ...row } = cleanMove(await req.json().catch(() => ({})));
  const { data, error } = await db().from('opp_moves')
    .update({ ...row, updated_at: new Date().toISOString() }).eq('id', id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(_req, { params }) {
  if (!(await requireTeam())) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const { id } = await params;
  const { error } = await db().from('opp_moves').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
