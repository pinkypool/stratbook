import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { COOKIE, NICK_COOKIE, isAuthed } from './auth';

// Серверный клиент: ключ команды уходит в заголовке, RLS в базе его проверяет
export function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { 'x-team-key': process.env.TEAM_PASSWORD || '' } },
    }
  );
}

export async function requireTeam() {
  const jar = await cookies();
  const ok = await isAuthed(jar.get(COOKIE)?.value);
  return ok ? { nick: decodeURIComponent(jar.get(NICK_COOKIE)?.value || '') || null } : null;
}

export function publicUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}

const str = (v, max = 4000) => (typeof v === 'string' ? v.trim().slice(0, max) || null : null);

export function cleanLineup(b) {
  return {
    map: str(b.map, 40),
    side: ['T', 'CT', 'ANY'].includes(b.side) ? b.side : 'T',
    nade: ['smoke', 'flash', 'molotov', 'he', 'decoy'].includes(b.nade) ? b.nade : 'smoke',
    title: str(b.title, 200) || 'Без названия',
    from_spot: str(b.from_spot, 200),
    to_spot: str(b.to_spot, 200),
    throw_type: str(b.throw_type, 100),
    description: str(b.description),
    pos_img: str(b.pos_img, 500),
    aim_img: str(b.aim_img, 500),
    result_img: str(b.result_img, 500),
    pos_note: str(b.pos_note, 500),
    aim_note: str(b.aim_note, 500),
    result_note: str(b.result_note, 500),
    video: str(b.video, 500),
    tags: Array.isArray(b.tags) ? b.tags.map((t) => str(t, 40)).filter(Boolean).slice(0, 15) : [],
  };
}

export function cleanStrat(b) {
  const uuid = /^[0-9a-f-]{36}$/i;
  return {
    map: str(b.map, 40),
    side: b.side === 'CT' ? 'CT' : 'T',
    kind: str(b.kind, 40) || 'execute',
    economy: ['buy', 'pistol', 'force', 'antiforce', 'eco', 'antieco'].includes(b.economy) ? b.economy : 'buy',
    name: str(b.name, 200) || 'Без названия',
    plan: str(b.plan, 10000),
    roles: str(b.roles, 4000),
    lineup_ids: Array.isArray(b.lineup_ids) ? b.lineup_ids.filter((x) => uuid.test(x)).slice(0, 40) : [],
    video: str(b.video, 500),
    image: str(b.image, 500),
    timeline: cleanTimeline(b.timeline),
  };
}

// Таймлайн раунда: [{t: '1:45', who: 'pinky', action: 'смок в CT', lineup_id}]
function cleanTimeline(arr) {
  if (!Array.isArray(arr)) return [];
  const uuid = /^[0-9a-f-]{36}$/i;
  return arr
    .map((x) => ({
      t: (str(x?.t, 8) || '').replace(/[^0-9:+.]/g, ''),
      who: str(x?.who, 32),
      action: str(x?.action, 300),
      lineup_id: uuid.test(x?.lineup_id || '') ? x.lineup_id : null,
    }))
    .filter((x) => x.action || x.who)
    .slice(0, 80);
}

export function cleanOpponent(b) {
  return {
    name: str(b.name, 80) || 'Без названия',
    tag: str(b.tag, 12),
    link: /^https:\/\//.test(b.link || '') ? str(b.link, 300) : null,
    notes: str(b.notes, 10000),
    players: Array.isArray(b.players)
      ? b.players
          .map((p) => ({ nick: str(p?.nick, 32), role: str(p?.role, 32), notes: str(p?.notes, 1000) }))
          .filter((p) => p.nick)
          .slice(0, 12)
      : [],
  };
}

export function cleanMove(b) {
  const uuid = /^[0-9a-f-]{36}$/i;
  return {
    opponent_id: uuid.test(b.opponent_id || '') ? b.opponent_id : null,
    map: str(b.map, 40) || 'any',
    side: ['T', 'CT', 'ANY'].includes(b.side) ? b.side : 'T',
    kind: str(b.kind, 40) || 'tendency',
    title: str(b.title, 200) || 'Без названия',
    what: str(b.what, 8000),
    counter: str(b.counter, 8000),
    when_text: str(b.when_text, 200),
    players: Array.isArray(b.players) ? b.players.map((x) => str(x, 32)).filter(Boolean).slice(0, 10) : [],
    video: str(b.video, 500),
    image: str(b.image, 500),
  };
}
