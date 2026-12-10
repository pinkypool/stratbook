'use client';
import { useState } from 'react';
import { NADES, ROSTER, nickColor, sortTimeline } from '@/lib/constants';

export function Nick({ who }) {
  if (!who) return <span className="nick" style={{ '--nc': '#8d98a8' }}>все</span>;
  return <span className="nick" style={{ '--nc': nickColor(who) }}>{who}</span>;
}

// Просмотр: шаги по времени, фильтр «мои действия»
export function TimelineView({ timeline, lineupsById, onOpenLineup }) {
  const steps = sortTimeline(timeline);
  const players = [...new Set(steps.map((s) => s.who).filter(Boolean))];
  const [only, setOnly] = useState('all');
  if (!steps.length) return null;
  const shown = only === 'all' ? steps : steps.filter((s) => s.who === only || !s.who);
  return (
    <section>
      <h3>Тайминги</h3>
      {players.length > 1 && (
        <div className="chips" style={{ margin: '8px 0' }}>
          <button className={`chip${only === 'all' ? ' on' : ''}`} onClick={() => setOnly('all')}>Все</button>
          {players.map((p) => (
            <button key={p} className={`chip${only === p ? ' on' : ''}`} onClick={() => setOnly(p)}>{p}</button>
          ))}
        </div>
      )}
      <ol className="tl">
        {shown.map((s, i) => {
          const l = s.lineup_id && lineupsById[s.lineup_id];
          return (
            <li key={i}>
              <span className="tl-t">{s.t || '—'}</span>
              <Nick who={s.who} />
              <span className="tl-a">{s.action}</span>
              {l && (
                <button className="chip tl-l" onClick={() => onOpenLineup(l)}>
                  <span className="dot" style={{ background: NADES[l.nade]?.color }} /> {l.title}
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <TlStyles />
    </section>
  );
}

// Редактор шагов для формы страты
export function TimelineEditor({ value, onChange, nicks, lineups }) {
  const rows = value || [];
  const upd = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const people = [...new Set([...ROSTER, ...nicks.filter((n) => n !== 'гость'), ...rows.map((r) => r.who).filter(Boolean)])];
  const add = () => {
    const last = rows[rows.length - 1];
    onChange([...rows, { t: '', who: last?.who || '', action: '', lineup_id: null }]);
  };
  return (
    <div className="tle">
      <div className="muted small">Тайминги: кто, когда и что делает. Таймер раунда идёт с 1:55 вниз, после плента пиши «+0:10».</div>
      {rows.map((r, i) => (
        <div className="tle-row" key={i}>
          <input className="tle-t" value={r.t || ''} onChange={(e) => upd(i, 't', e.target.value)} placeholder="1:45" inputMode="numeric" aria-label="Время" />
          <div className="tle-w chips" role="radiogroup" aria-label="Игрок">
            {['', ...people].map((n) => (
              <button type="button" key={n || 'all'} role="radio" aria-checked={(r.who || '') === n}
                className={`chip tchip${(r.who || '') === n ? ' on' : ''}`}
                style={n ? { '--cc': nickColor(n) } : undefined}
                onClick={() => upd(i, 'who', n)}>{n || 'все'}</button>
            ))}
          </div>
          <input className="tle-a" value={r.action || ''} onChange={(e) => upd(i, 'action', e.target.value)} placeholder="смок в CT" aria-label="Действие" />
          <select className="tle-l" value={r.lineup_id || ''} onChange={(e) => upd(i, 'lineup_id', e.target.value || null)} aria-label="Раскидка">
            <option value="">— без раскидки —</option>
            {lineups.map((l) => <option key={l.id} value={l.id}>{NADES[l.nade]?.label} · {l.title}</option>)}
          </select>
          <div className="tle-b">
            <button type="button" className="btn ghost" disabled={i === 0} onClick={() => { const c = [...rows]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; onChange(c); }} aria-label="Выше">↑</button>
            <button type="button" className="btn ghost danger" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label="Удалить шаг">✕</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn" onClick={add} style={{ justifySelf: 'start' }}>+ Шаг</button>
      <style>{`
        .tle{display:grid;gap:8px}
        .tle-row{display:grid;grid-template-columns:78px minmax(0,1fr) auto;gap:6px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}
        .tle-w{grid-column:2/3}.tle-a{grid-column:1/3}.tle-l{grid-column:1/3}.tle-b{grid-row:1;grid-column:3}
        .tchip{min-height:32px;padding:4px 10px;font-size:13px}
        .tchip[style]{color:var(--cc)}.tchip[style].on{background:var(--cc);border-color:var(--cc);color:#0d1015}
        .tle-b{display:flex;gap:2px}.tle-b .btn{padding:0 10px}
        @media(max-width:600px){.tle-w{grid-column:1/-1;grid-row:2}.tle-a,.tle-l{grid-column:1/-1}}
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
      .tl li{display:grid;grid-template-columns:58px auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}
      .tl-t{font-family:var(--f-head);font-weight:700;font-size:20px;font-variant-numeric:tabular-nums;white-space:nowrap}
      .tl-l{display:inline-flex;align-items:center;gap:6px}.tl-l .dot{width:8px;height:8px;border-radius:50%}
      @media(max-width:600px){.tl li{grid-template-columns:52px auto minmax(0,1fr)}.tl-l{grid-column:2/-1}}
    `}</style>
  );
}
