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
    radar: cleanRadar(b.radar),
  };
}

// Схема на радаре v2: путь игрока (нарисован мышкой) + действия на пути
function cleanRadar(r) {
  if (!r || typeof r !== 'object') return {};
  const num = (v) => (Number.isFinite(+v) ? Math.min(1, Math.max(0, Math.round(+v * 10000) / 10000)) : null);
  const tm = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? null : Math.max(-60, Math.min(200, Math.round(+v))));
  if (r.v !== 2) return {}; // старый формат клиент уже переводит в новый
  const players = {};
  Object.entries(r.players || {}).slice(0, 10).forEach(([nick, pl]) => {
    const k = str(nick, 32);
    if (!k || !pl || typeof pl !== 'object') return;
    const path = (Array.isArray(pl.path) ? pl.path : []).slice(0, 300).map((p) => ({ x: num(p?.x), y: num(p?.y) })).filter((p) => p.x !== null && p.y !== null);
    if (!path.length) return;
    const actions = (Array.isArray(pl.actions) ? pl.actions : []).slice(0, 20).map((a) => ({
      s: Math.max(0, Math.min(path.length - 1, Math.round(+a?.s || 0))),
      text: str(a?.text, 120),
      nade: ['smoke', 'flash', 'molotov', 'he'].includes(a?.nade) ? a.nade : null,
      tx: a?.tx == null ? null : num(a.tx),
      ty: a?.ty == null ? null : num(a.ty),
      wait: Number.isFinite(+a?.wait) ? Math.max(0, Math.min(60, Math.round(+a.wait * 10) / 10)) : null,
    }));
    players[k] = { path, start: tm(pl.start), actions };
  });
  return Object.keys(players).length ? { v: 2, players } : {};
}

// Таймлайн раунда: [{t: '1:45', who: 'pinky', action: 'смок в CT', lineup_id}]
function cleanTimeline(arr) {
  if (!Array.isArray(arr)) return [];
  const uuid = /^[0-9a-f-]{36}$/i;
  return arr
    .map((x) => {
      const who = (Array.isArray(x?.who) ? x.who : [x?.who]).map((w) => str(w, 32)).filter(Boolean).slice(0, 5);
      return {
        g: str(x?.g, 16),
        t: (str(x?.t, 8) || '').replace(/[^0-9:+.]/g, ''),
        who,
        action: str(x?.action, 300),
        lineup_id: uuid.test(x?.lineup_id || '') ? x.lineup_id : null,
      };
    })
    .filter((x) => x.action || x.who.length || x.lineup_id)
    .slice(0, 120);
}

const MAP_IDS = ['ancient', 'anubis', 'cache', 'dust2', 'inferno', 'mirage', 'nuke'];
const POOL = ['permaban', 'ban', 'neutral', 'pick', 'comfort', 'unknown'];

function cleanProfile(p) {
  p = p && typeof p === 'object' ? p : {};
  const map_pool = {};
  MAP_IDS.forEach((m) => {
    const x = p.map_pool?.[m] || {};
    const positions = {};
    if (x.positions && typeof x.positions === 'object') {
      Object.entries(x.positions).slice(0, 12).forEach(([nick, v]) => {
        const k = str(nick, 32);
        if (k) positions[k] = { t: str(v?.t, 120), ct: str(v?.ct, 120) };
      });
    }
    map_pool[m] = { status: POOL.includes(x.status) ? x.status : 'unknown', notes: str(x.notes, 600), positions };
  });
  const https = (u) => (/^https:\/\//.test(u || '') ? str(u, 300) : null);
  return {
    map_pool,
    veto_notes: str(p.veto_notes, 2000),
    // результат FACEIT/ИИ пишет сервер; клиент только пересылает его обратно без изменений
    faceit: p.faceit && typeof p.faceit === 'object' && JSON.stringify(p.faceit).length < 150000 ? p.faceit : null,
    our_bans: Array.isArray(p.our_bans) ? p.our_bans.filter((m) => MAP_IDS.includes(m)).slice(0, 7) : [],
    our_picks: Array.isArray(p.our_picks) ? p.our_picks.filter((m) => MAP_IDS.includes(m)).slice(0, 7) : [],
    style: Array.isArray(p.style) ? p.style.map((t) => str(t, 60)).filter(Boolean).slice(0, 20) : [],
    gameplan: str(p.gameplan, 6000),
    weaknesses: str(p.weaknesses, 4000),
    strengths: str(p.strengths, 4000),
    pistol_t: str(p.pistol_t, 2000),
    pistol_ct: str(p.pistol_ct, 2000),
    economy: str(p.economy, 3000),
    timeouts: str(p.timeouts, 2000),
    next_match: {
      date: /^\d{4}-\d{2}-\d{2}$/.test(p.next_match?.date || '') ? p.next_match.date : null,
      event: str(p.next_match?.event, 100),
      format: ['bo1', 'bo3', 'bo5'].includes(p.next_match?.format) ? p.next_match.format : null,
    },
    matches: Array.isArray(p.matches)
      ? p.matches.map((m) => ({
          date: /^\d{4}-\d{2}-\d{2}$/.test(m?.date || '') ? m.date : null,
          vs: str(m?.vs, 80),
          event: str(m?.event, 100),
          map: MAP_IDS.includes(m?.map) ? m.map : null,
          score: (str(m?.score, 12) || '').replace(/[^0-9:\-–]/g, '') || null,
          result: ['W', 'L', 'D'].includes(m?.result) ? m.result : null,
          link: https(m?.link),
          notes: str(m?.notes, 800),
        })).filter((m) => m.vs || m.map || m.score).slice(0, 80)
      : [],
  };
}

export function cleanOpponent(b) {
  const row = {
    name: str(b.name, 80) || 'Без названия',
    tag: str(b.tag, 12),
    link: /^https:\/\//.test(b.link || '') ? str(b.link, 300) : null,
    notes: str(b.notes, 10000),
    players: Array.isArray(b.players)
      ? b.players
          .map((p) => ({
            nick: str(p?.nick, 32), role: str(p?.role, 32), notes: str(p?.notes, 1000),
          }))
          .filter((p) => p.nick)
          .slice(0, 12)
      : [],
  };
  if (b.profile !== undefined) row.profile = cleanProfile(b.profile);
  return row;
}

export function cleanMove(b) {
  const uuid = /^[0-9a-f-]{36}$/i;
  return {
    opponent_id: uuid.test(b.opponent_id || '') ? b.opponent_id : null,
    map: str(b.map, 40) || 'any',
    side: ['T', 'CT', 'ANY'].includes(b.side) ? b.side : 'T',
    kind: str(b.kind, 40) || 'default',
    economy: ['buy', 'pistol', 'force', 'antiforce', 'eco', 'antieco', 'custom'].includes(b.economy) ? b.economy : 'buy',
    title: str(b.title, 200) || 'Без названия',
    what: str(b.what, 8000),
    counter: str(b.counter, 8000),
    when_text: str(b.when_text, 200),
    players: Array.isArray(b.players) ? b.players.map((x) => str(x, 32)).filter(Boolean).slice(0, 10) : [],
    video: str(b.video, 500),
    image: str(b.image, 500),
  };
}
