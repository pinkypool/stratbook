// Логика схемы на радаре (без React): время точек и позиции в момент T
export const START = 115; // 1:55 — старт раунда
export const STEP = 6;    // если время не указано — 6 секунд между точками

// Проставляем время всем точкам: известные — как есть, между ними — равномерно
export function fillTimes(pts) {
  const n = pts.length;
  if (!n) return [];
  const t = pts.map((p) => (p.t === null || p.t === undefined ? null : +p.t));
  if (t[0] === null) t[0] = START;
  for (let i = 1; i < n; i++) {
    if (t[i] !== null) continue;
    let j = i;
    while (j < n && t[j] === null) j++;
    if (j < n) {
      const a = t[i - 1], b = t[j], k = j - (i - 1);
      for (let m = i; m < j; m++) t[m] = Math.round(a - ((a - b) * (m - (i - 1))) / k);
      i = j;
    } else {
      for (let m = i; m < n; m++) t[m] = t[m - 1] - STEP;
      break;
    }
  }
  // время не должно расти по ходу пути
  for (let i = 1; i < n; i++) if (t[i] > t[i - 1]) t[i] = t[i - 1];
  return pts.map((p, i) => ({ ...p, tt: t[i] }));
}

export function posAt(timed, T) {
  if (!timed.length) return null;
  if (T >= timed[0].tt) return { x: timed[0].x, y: timed[0].y, moving: false };
  const last = timed[timed.length - 1];
  if (T <= last.tt) return { x: last.x, y: last.y, moving: false };
  for (let i = 0; i < timed.length - 1; i++) {
    const a = timed[i], b = timed[i + 1];
    if (T <= a.tt && T >= b.tt) {
      const k = a.tt === b.tt ? 1 : (a.tt - T) / (a.tt - b.tt);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, moving: true };
    }
  }
  return { x: last.x, y: last.y, moving: false };
}

// Длительность эффекта гранаты (сек)
export const NADE_FX = { smoke: 18, molotov: 7, flash: 1.2, he: 1 };

export function nadeTime(n, timedPlayers) {
  if (n.t !== null && n.t !== undefined) return +n.t;
  // без времени — когда кидающий дошёл до конца пути, иначе на 1:40
  const p = n.who && timedPlayers[n.who];
  return p && p.length ? p[p.length - 1].tt : 100;
}

export function bounds(radar) {
  const timed = Object.fromEntries(Object.entries(radar?.players || {}).map(([k, v]) => [k, fillTimes(v)]));
  let end = START;
  Object.values(timed).forEach((pts) => pts.forEach((p) => { if (p.tt < end) end = p.tt; }));
  (radar?.nades || []).forEach((n) => { const t = nadeTime(n, timed); if (t - 2 < end) end = t - 2; });
  return { timed, end: Math.max(-40, Math.min(end - 3, START - 10)) };
}

export const fmt = (sec) => {
  const s = Math.round(sec);
  if (s < 0) return `+${Math.floor(-s / 60)}:${String(-s % 60).padStart(2, '0')}`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
