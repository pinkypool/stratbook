import 'server-only';

const API = 'https://open.faceit.com/data/v4';
const MAP_ID = { de_ancient: 'ancient', de_anubis: 'anubis', de_cache: 'cache', de_dust2: 'dust2', de_inferno: 'inferno', de_mirage: 'mirage', de_nuke: 'nuke', de_train: 'train', de_overpass: 'overpass', de_vertigo: 'vertigo' };

async function fc(path) {
  const r = await fetch(API + path, { headers: { Authorization: `Bearer ${process.env.FACEIT_API_KEY}` }, cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`FACEIT ${r.status} на ${path.split('?')[0]}`);
  return r.json();
}

// параллельно, но не больше n запросов сразу
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; try { out[k] = await fn(items[k]); } catch { out[k] = null; } }
  }));
  return out;
}

// Ссылки: команда faceit.com/../teams/<uuid> или игроки faceit.com/../players/<nick>, можно просто ник
export function parseLinks(text) {
  const teams = new Set(), nicks = new Set();
  String(text || '').split(/[\s,]+/).map((x) => x.trim()).filter(Boolean).slice(0, 12).forEach((u) => {
    const t = /teams\/([0-9a-f-]{36})/i.exec(u);
    const p = /players(?:-modal)?\/([^/?#]+)/i.exec(u);
    if (t) teams.add(t[1].toLowerCase());
    else if (p) nicks.add(decodeURIComponent(p[1]));
    else if (/^[\w.-]{2,32}$/.test(u)) nicks.add(u);
  });
  return { teams: [...teams], nicks: [...nicks] };
}

export async function collect({ teams, nicks }) {
  if (!process.env.FACEIT_API_KEY) throw new Error('Не задан FACEIT_API_KEY в настройках Vercel');
  const roster = new Map(); // player_id -> nickname
  let teamName = null;
  for (const t of teams.slice(0, 2)) {
    const team = await fc(`/teams/${t}`);
    if (!team) continue;
    teamName ||= team.name || team.nickname;
    (team.members || []).forEach((m) => roster.set(m.user_id, m.nickname));
  }
  const found = await pool(nicks.slice(0, 10), 4, (n) => fc(`/players?nickname=${encodeURIComponent(n)}&game=cs2`));
  found.forEach((p) => { if (p?.player_id) roster.set(p.player_id, p.nickname); });
  if (!roster.size) throw new Error('Не нашёл ни команду, ни игроков по этим ссылкам');

  const ids = [...roster.keys()].slice(0, 10);
  const need = Math.min(3, ids.length);
  const hist = await pool(ids, 4, (id) => fc(`/players/${id}/history?game=cs2&offset=0&limit=40`));
  const seen = new Map();
  hist.forEach((h) => (h?.items || []).forEach((m) => {
    if (seen.has(m.match_id)) return;
    let best = 0;
    for (const f of Object.values(m.teams || {})) {
      const c = (f.players || []).filter((p) => roster.has(p.player_id)).length;
      if (c > best) best = c;
    }
    if (best >= need) seen.set(m.match_id, m);
  }));
  const picked = [...seen.values()].sort((a, b) => (b.started_at || 0) - (a.started_at || 0)).slice(0, 15);

  const stats = await pool(picked, 5, (m) => fc(`/matches/${m.match_id}/stats`));
  const maps = {}, players = {}, matches = [];
  picked.forEach((m, k) => {
    const st = stats[k];
    (st?.rounds || []).forEach((rd) => {
      const tms = rd.teams || [];
      const mine = tms.map((t, i) => [i, (t.players || []).filter((p) => roster.has(p.player_id)).length]).sort((a, b) => b[1] - a[1])[0];
      if (!mine || mine[1] < need) return;
      const us = tms[mine[0]], them = tms[1 - mine[0]] || {};
      const raw = rd.round_stats?.Map || '';
      const map = MAP_ID[raw] || raw.replace(/^de_/, '');
      let sf = +(us.team_stats?.['Final Score'] ?? NaN), sa = +(them.team_stats?.['Final Score'] ?? NaN);
      if (Number.isNaN(sf) || Number.isNaN(sa)) {
        // запасной вариант: «13 / 9» и победитель по team_id
        const [a = 0, b = 0] = String(rd.round_stats?.Score || '').split('/').map((x) => +x.trim() || 0);
        const hi = Math.max(a, b), lo = Math.min(a, b);
        const won = rd.round_stats?.Winner ? rd.round_stats.Winner === us.team_id : a >= b;
        sf = won ? hi : lo; sa = won ? lo : hi;
      }
      const win = us.team_stats?.['Team Win'] != null ? String(us.team_stats['Team Win']) === '1' : sf > sa;
      maps[map] ||= { played: 0, w: 0, l: 0, rf: 0, ra: 0 };
      Object.assign(maps[map], { played: maps[map].played + 1, w: maps[map].w + (win ? 1 : 0), l: maps[map].l + (win ? 0 : 1), rf: maps[map].rf + sf, ra: maps[map].ra + sa });
      (us.players || []).filter((p) => roster.has(p.player_id)).forEach((p) => {
        const s = p.player_stats || {};
        const x = (players[p.nickname] ||= { maps: 0, k: 0, d: 0, adr: 0, hs: 0, mvp: 0 });
        x.maps++; x.k += +s.Kills || 0; x.d += +s.Deaths || 0; x.adr += +s.ADR || 0; x.hs += +(s['Headshots %'] || 0); x.mvp += +s.MVPs || 0;
      });
      matches.push({
        date: m.started_at ? new Date(m.started_at * 1000).toISOString().slice(0, 10) : null,
        vs: them.team_stats?.Team || them.team_id || '?',
        event: m.competition_name || null,
        map, score: `${sf}-${sa}`, result: win ? 'W' : 'L',
        link: m.faceit_url ? m.faceit_url.replace('{lang}', 'ru') : null,
      });
    });
  });
  Object.values(players).forEach((x) => { x.kd = +(x.k / Math.max(1, x.d)).toFixed(2); x.adr = +(x.adr / x.maps).toFixed(1); x.hs = Math.round(x.hs / x.maps); });
  return { team: teamName, roster: [...roster.values()], maps, players, matches, sources: { teams, nicks } };
}

// ИИ-разбор через OpenAI (ключ в OPENAI_API_KEY)
export async function analyze(data, opp) {
  if (!process.env.OPENAI_API_KEY) return { error: 'Не задан OPENAI_API_KEY — статистика собрана, разбор ИИ пропущен' };
  const pool = ['ancient', 'anubis', 'cache', 'dust2', 'inferno', 'mirage', 'nuke'];
  const sys = `Ты аналитик CS2-команды DNK. По статистике последних FACEIT-матчей соперника дай короткий практичный разбор на русском.
Пул карт (используй только эти id): ${pool.join(', ')}.
Верни строго JSON: {"summary": "3-6 предложений", "their_picks": [id], "their_bans": [id], "our_bans": [id], "our_picks": [id],
"players": [{"nick": "...", "note": "1 предложение"}], "tips": ["короткие советы, 3-6 шт"]}.
their_bans — карты, которые они почти не играют. Не выдумывай факты, которых нет в данных; если данных мало — так и скажи в summary.`;
  const user = JSON.stringify({ opponent: opp.name, roster_roles: opp.players || [], our_notes: opp.notes || '', stats: { maps: data.maps, players: data.players, last_matches: data.matches.slice(0, 15) } });
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-5-mini',
      messages: [{ role: 'system', content: sys }, { role: 'user', content: user }],
      response_format: { type: 'json_object' },
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { error: `OpenAI: ${j.error?.message || r.status}` };
  try {
    const a = JSON.parse(j.choices?.[0]?.message?.content || '{}');
    const ids = (x) => (Array.isArray(x) ? x.filter((m) => pool.includes(m)).slice(0, 7) : []);
    return {
      summary: String(a.summary || '').slice(0, 3000),
      their_picks: ids(a.their_picks), their_bans: ids(a.their_bans), our_bans: ids(a.our_bans), our_picks: ids(a.our_picks),
      players: Array.isArray(a.players) ? a.players.slice(0, 10).map((p) => ({ nick: String(p.nick || '').slice(0, 32), note: String(p.note || '').slice(0, 300) })) : [],
      tips: Array.isArray(a.tips) ? a.tips.slice(0, 8).map((t) => String(t).slice(0, 300)) : [],
      model: process.env.OPENAI_MODEL || 'gpt-5-mini',
    };
  } catch {
    return { error: 'ИИ вернул непонятный ответ, попробуй ещё раз' };
  }
}
