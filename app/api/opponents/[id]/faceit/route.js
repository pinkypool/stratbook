import { NextResponse } from 'next/server';
import { db, requireTeam } from '@/lib/db';
import { parseLinks, collect, analyze } from '@/lib/faceit';

export const maxDuration = 120;

export async function POST(req, { params }) {
  if (!(await requireTeam())) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const { id } = await params;
  const { links, ai = true } = await req.json().catch(() => ({}));
  const parsed = parseLinks(links);
  if (!parsed.teams.length && !parsed.nicks.length) return NextResponse.json({ error: 'Вставь ссылку на команду или на игроков FACEIT' }, { status: 400 });

  const sb = db();
  const { data: opp, error: e1 } = await sb.from('opponents').select('*').eq('id', id).maybeSingle();
  if (e1 || !opp) return NextResponse.json({ error: e1?.message || 'Соперник не найден' }, { status: 404 });

  let data;
  try { data = await collect(parsed); }
  catch (e) { return NextResponse.json({ error: e.message }, { status: 400 }); }

  const ai_result = ai && data.matches.length ? await analyze(data, opp) : null;
  const faceit = { ...data, links: String(links).slice(0, 2000), ai: ai_result, fetched_at: new Date().toISOString() };
  const patch = { profile: { ...(opp.profile || {}), faceit }, updated_at: new Date().toISOString() };
  // если состав пустой — берём ники с FACEIT
  if (!(opp.players || []).length) patch.players = data.roster.slice(0, 7).map((nick) => ({ nick, role: null, notes: null }));
  const { error: e2 } = await sb.from('opponents').update(patch).eq('id', id);
  if (e2) return NextResponse.json({ error: e2.message }, { status: 500 });
  return NextResponse.json({ ok: true, matches: data.matches.length, ai: !!ai_result && !ai_result.error });
}
