'use client';
import { useState } from 'react';
import { NADES, ROSTER, nickColor, sortTimeline, whoList } from '@/lib/constants';

export function Nick({ who }) {
  if (!who) return <span className="nick" style={{ '--nc': '#8d98a8' }}>все</span>;
  return <span className="nick" style={{ '--nc': nickColor(who) }}>{who}</span>;
}

// Склеиваем подряд идущие строки одного шага (по g, иначе по времени)
function groupSteps(rows) {
  const out = [];
  rows.forEach((r, i) => {
    const last = out[out.length - 1];
    if (last && r.g && last.key === r.g) last.lines.push(r);
    else out.push({ key: r.g || `i${i}`, t: r.t, lines: [r] });
  });
  return out;
}

// Просмотр: шаги по времени, в шаге — строки игроков; фильтр «мои действия»
export function TimelineView({ timeline, lineupsById, onOpenLineup }) {
  const sorted = sortTimeline(timeline);
  const players = [...new Set(sorted.flatMap(whoList))];
  const [only, setOnly] = useState('all');
  if (!sorted.length) return null;
  const rows = only === 'all' ? sorted : sorted.filter((s) => { const w = whoList(s); return !w.length || w.includes(only); });
  const steps = groupSteps(rows);
  return (
    <section>
      <h3>Тайминги</h3>
      {players.length > 1 && (
        <div className="chips" style={{ margin: '8px 0' }}>
          <button className={`chip${only === 'all' ? ' on' : ''}`} onClick={() => setOnly('all')}>Все</button>
          {players.map((p) => (
            <button key={p} className={`chip${only === p ? ' on' : ''}`} style={{ '--nc': nickColor(p) }} onClick={() => setOnly(p)}>{p}</button>
          ))}
        </div>
      )}
      <ol className="tl">
        {steps.map((st) => (
          <li key={st.key}>
            <span className="tl-t">{st.t || '—'}</span>
            <div className="tl-lines">
              {st.lines.map((s, i) => {
                const l = s.lineup_id && lineupsById[s.lineup_id];
                const w = whoList(s);
                return (
                  <div key={i} className="tl-line">
                    <span className="tl-who">{w.length ? w.map((x) => <Nick key={x} who={x} />) : <Nick who="" />}</span>
                    <span className="tl-a">{s.action}</span>
                    {l && (
                      <button className="chip tl-l" onClick={() => onOpenLineup(l)}>
                        <span className="dot" style={{ background: NADES[l.nade]?.color }} /> {l.title}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
      <TlStyles />
    </section>
  );
}

let gid = 0;
const newG = () => `g${Date.now().toString(36)}${(gid++).toString(36)}`;

// Редактор: шаг = время + несколько строк (игроки → действие → граната)
export function TimelineEditor({ value, onChange, nicks, lineups }) {
  // у старых записей нет g — каждая строка своим шагом
  const rows = (value || []).map((r, i) => ({ ...r, who: whoList(r), g: r.g || `old${i}` }));
  const people = [...new Set([...ROSTER, ...nicks.filter((n) => n !== 'гость'), ...rows.flatMap((r) => r.who)])];
  const steps = [];
  rows.forEach((r, idx) => {
    let st = steps.find((s) => s.g === r.g);
    if (!st) steps.push((st = { g: r.g, t: r.t, idx: [] }));
    st.idx.push(idx);
  });
  const emit = (next) => onChange(next);
  const updRow = (i, patch) => emit(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const setTime = (g, t) => emit(rows.map((r) => (r.g === g ? { ...r, t } : r)));
  const toggleWho = (i, n) => {
    const cur = rows[i].who;
    updRow(i, { who: n === '' ? [] : cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n] });
  };
  const addLine = (g, t) => {
    const last = rows.map((r, j) => [r, j]).filter(([r]) => r.g === g).pop();
    const at = last ? last[1] + 1 : rows.length;
    emit([...rows.slice(0, at), { g, t, who: [], action: '', lineup_id: null }, ...rows.slice(at)]);
  };
  const addStep = () => emit([...rows, { g: newG(), t: '', who: [], action: '', lineup_id: null }]);
  const delLine = (i) => emit(rows.filter((_, j) => j !== i));
  const delStep = (g) => emit(rows.filter((r) => r.g !== g));
  const moveStep = (si, dir) => {
    const order = steps.map((s) => s.g);
    const j = si + dir;
    if (j < 0 || j >= order.length) return;
    [order[si], order[j]] = [order[j], order[si]];
    emit(order.flatMap((g) => rows.filter((r) => r.g === g)));
  };

  return (
    <div className="tle">
      <div className="muted small">Тайминги: время → кто → что делает. В один тайминг можно добавить несколько игроков, у каждого своё действие. Таймер идёт с 1:55 вниз, после плента пиши «+0:10».</div>
      {steps.map((st, si) => (
        <div key={st.g} className="tle-step">
          <div className="tle-sh">
            <input className="tle-t" value={st.t || ''} onChange={(e) => setTime(st.g, e.target.value)} placeholder="1:45" inputMode="numeric" aria-label="Время" />
            <span className="muted small" style={{ flex: 1 }}>шаг {si + 1}</span>
            <button type="button" className="btn ghost" disabled={si === 0} onClick={() => moveStep(si, -1)} aria-label="Шаг выше">↑</button>
            <button type="button" className="btn ghost" disabled={si === steps.length - 1} onClick={() => moveStep(si, 1)} aria-label="Шаг ниже">↓</button>
            <button type="button" className="btn ghost danger" onClick={() => delStep(st.g)} aria-label="Удалить шаг">✕</button>
          </div>
          {st.idx.map((i) => {
            const r = rows[i];
            return (
              <div key={i} className="tle-line">
                <div className="chips" role="group" aria-label="Игроки">
                  <button type="button" className={`chip tchip${r.who.length === 0 ? ' on' : ''}`} onClick={() => toggleWho(i, '')}>все</button>
                  {people.map((n) => (
                    <button type="button" key={n} aria-pressed={r.who.includes(n)}
                      className={`chip tchip${r.who.includes(n) ? ' on' : ''}`} style={{ '--cc': nickColor(n) }}
                      onClick={() => toggleWho(i, n)}>{n}</button>
                  ))}
                </div>
                <div className="tle-ar">
                  <input value={r.action || ''} onChange={(e) => updRow(i, { action: e.target.value })}
                    placeholder={r.who.length > 1 ? 'общее действие: выход на A' : 'смок в CT / флешка над A'} aria-label="Действие" />
                  <select value={r.lineup_id || ''} onChange={(e) => updRow(i, { lineup_id: e.target.value || null })} aria-label="Граната">
                    <option value="">— без гранаты —</option>
                    {lineups.map((l) => <option key={l.id} value={l.id}>{NADES[l.nade]?.label} · {l.title}</option>)}
                  </select>
                  {st.idx.length > 1 && <button type="button" className="btn ghost danger" onClick={() => delLine(i)} aria-label="Убрать строку">✕</button>}
                </div>
              </div>
            );
          })}
          <button type="button" className="btn ghost small" style={{ justifySelf: 'start' }} onClick={() => addLine(st.g, st.t)}>+ ещё игрок в этот тайминг</button>
        </div>
      ))}
      <button type="button" className="btn" onClick={addStep} style={{ justifySelf: 'start' }}>+ Шаг</button>
      <style>{`
        .tle{display:grid;gap:10px}
        .tle-step{border:1px solid var(--line);border-radius:12px;padding:10px;display:grid;gap:10px;background:#11161d}
        .tle-sh{display:flex;align-items:center;gap:6px}
        .tle-t{width:90px;font:700 18px var(--f-head);text-align:center}
        .tle-sh .btn{padding:0 10px}
        .tle-line{display:grid;gap:6px;padding:8px 0 2px;border-top:1px dashed var(--line)}
        .tle-ar{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) auto;gap:6px}
        .tchip{min-height:32px;padding:4px 10px;font-size:13px}
        .tchip[style]{color:var(--cc)}.tchip[style].on{background:var(--cc);border-color:var(--cc);color:#0d1015}
        .btn.small{min-height:30px;font-size:13px;padding:0 10px}
        @media(max-width:600px){.tle-ar{grid-template-columns:minmax(0,1fr) auto}.tle-ar select{grid-column:1/-1;grid-row:2}}
      `}</style>
    </div>
  );
}

function TlStyles() {
  return (
    <style>{`
      .nick{display:inline-flex;align-items:center;font-weight:700;font-size:13px;padding:2px 9px;border-radius:6px;
        color:var(--nc);background:color-mix(in srgb,var(--nc) 16%,transparent);white-space:nowrap}
      .tl{list-style:none;margin:8px 0 0;padding:0;display:grid}
      .tl>li{display:grid;grid-template-columns:58px minmax(0,1fr);gap:10px;align-items:start;padding:9px 0;border-bottom:1px solid var(--line)}
      .tl-t{font-family:var(--f-head);font-weight:700;font-size:20px;font-variant-numeric:tabular-nums;white-space:nowrap;padding-top:2px}
      .tl-lines{display:grid;gap:6px}
      .tl-line{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
      .tl-who{display:inline-flex;gap:4px;flex-wrap:wrap}
      .tl-l{display:inline-flex;align-items:center;gap:6px}.tl-l .dot{width:8px;height:8px;border-radius:50%}
    `}</style>
  );
}
