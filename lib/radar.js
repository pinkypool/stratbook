// Схема на радаре v2 (без React).
// players: { nick: { path:[{x,y}], start: сек|null, actions:[{s: индекс точки пути, text, nade, tx, ty, wait}] } }
// Координаты 0..1, время — секунды таймера раунда (1:55 = 115, идёт вниз).

export const START = 115;
export const SPEED = 0.055;   // доля радара в секунду (~18 сек через всю карту)
export const FLIGHT = 1.2;    // полёт гранаты, сек
export const NADE_FX = { smoke: 18, molotov: 7, flash: 1.2, he: 1 };

// Старый формат (точки + отдельные гранаты) → новый
export function normalize(radar) {
  if (!radar || typeof radar !== 'object') return { v: 2, players: {} };
  if (radar.v === 2) return { v: 2, players: radar.players || {} };
  const players = {};
  Object.entries(radar.players || {}).forEach(([nick, pts]) => {
    if (Array.isArray(pts) && pts.length) players[nick] = { path: pts.map((p) => ({ x: p.x, y: p.y })), start: null, actions: [] };
  });
  (radar.nades || []).forEach((n) => {
    const nick = n.who && players[n.who] ? n.who : Object.keys(players)[0];
    if (!nick) return;
    const pl = players[nick];
    pl.actions.push({ s: pl.path.length - 1, text: '', nade: n.type, tx: n.x, ty: n.y, wait: 1 });
  });
  return { v: 2, players };
}

export function hasRadar(radar) {
  const r = normalize(radar);
  return Object.values(r.players).some((p) => (p.path || []).length > 1 || (p.actions || []).length);
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Упрощение линии (Рамер — Дуглас — Пекер)
export function simplify(pts, eps = 0.003) {
  if (pts.length < 3) return pts;
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let max = 0, idx = -1;
    const A = pts[a], B = pts[b];
    const L = dist(A, B) || 1e-9;
    for (let i = a + 1; i < b; i++) {
      const P = pts[i];
      const d = Math.abs((B.x - A.x) * (A.y - P.y) - (A.x - P.x) * (B.y - A.y)) / L;
      if (d > max) { max = d; idx = i; }
    }
    if (max > eps) { keep[idx] = true; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// Ключевые кадры игрока: [{t, d}] — к моменту t пройдено расстояние d (паузы — два кадра с одним d)
export function build(pl) {
  const path = pl.path || [];
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum[i] = cum[i - 1] + dist(path[i - 1], path[i]);
  const start = pl.start ?? START;
  const acts = [...(pl.actions || [])].map((a, k) => ({ ...a, k })).sort((a, b) => a.s - b.s);
  const keys = [{ t: start, d: 0 }];
  const times = {};
  let t = start, d = 0;
  for (const a of acts) {
    const ad = cum[Math.min(a.s, cum.length - 1)] || 0;
    t -= Math.max(0, ad - d) / SPEED; d = ad;
    keys.push({ t, d });
    times[a.k] = t;
    const w = a.wait ?? (a.nade ? 1 : 0.6);
    if (w > 0) { t -= w; keys.push({ t, d }); }
  }
  const total = cum[cum.length - 1] || 0;
  t -= Math.max(0, total - d) / SPEED;
  keys.push({ t, d: total });
  return { path, cum, keys, times, end: t };
}

function pointAtDist(b, D) {
  const { path, cum } = b;
  if (!path.length) return null;
  if (D <= 0) return { ...path[0], i: 0 };
  for (let i = 1; i < path.length; i++) {
    if (D <= cum[i]) {
      const k = (D - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1e-9);
      return { x: path[i - 1].x + (path[i].x - path[i - 1].x) * k, y: path[i - 1].y + (path[i].y - path[i - 1].y) * k, i };
    }
  }
  return { ...path[path.length - 1], i: path.length };
}

export function distAt(b, T) {
  const { keys } = b;
  if (T >= keys[0].t) return 0;
  for (let i = 1; i < keys.length; i++) {
    if (T >= keys[i].t) {
      const a = keys[i - 1], c = keys[i];
      const k = a.t === c.t ? 1 : (a.t - T) / (a.t - c.t);
      return a.d + (c.d - a.d) * k;
    }
  }
  return keys[keys.length - 1].d;
}

export function posAt(b, T) { return pointAtDist(b, distAt(b, T)); }

// Пройденная часть пути к моменту T (для сплошной линии)
export function traveled(b, T) {
  const p = posAt(b, T);
  if (!p) return [];
  return [...b.path.slice(0, p.i), { x: p.x, y: p.y }];
}

export function buildAll(radar) {
  const r = normalize(radar);
  const out = {};
  let end = START - 10;
  Object.entries(r.players).forEach(([nick, pl]) => {
    if (!(pl.path || []).length) return;
    const b = build(pl);
    out[nick] = { ...b, pl };
    end = Math.min(end, b.end);
    (pl.actions || []).forEach((a, k) => {
      if (a.nade && b.times[k] !== undefined) end = Math.min(end, b.times[k] - FLIGHT - Math.min(NADE_FX[a.nade] || 1, 4));
    });
  });
  return { players: out, end: Math.max(-40, end - 2) };
}

export function nearestOnPath(path, x, y) {
  let best = -1, bd = Infinity;
  path.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } });
  return { i: best, d: bd };
}

export const fmt = (sec) => {
  const s = Math.round(sec);
  if (s < 0) return `+${Math.floor(-s / 60)}:${String(-s % 60).padStart(2, '0')}`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
