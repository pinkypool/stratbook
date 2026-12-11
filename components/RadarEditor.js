'use client';
import { useMemo, useRef, useState } from 'react';
import { NADES, nickColor, timeSec } from '@/lib/constants';
import { fillTimes, fmt } from '@/lib/radar';
import RadarView, { NadeMark } from './RadarView';

const S = 1000;
const NADE_TYPES = ['smoke', 'flash', 'molotov', 'he'];

// Рисование схемы: выбрал игрока → кликаешь путь; выбрал гранату → кликаешь, куда падает.
// Точки можно таскать; у выбранной точки можно задать время.
export default function RadarEditor({ map, value, onChange, people }) {
  const radar = { players: value?.players || {}, nades: value?.nades || [] };
  const [mode, setMode] = useState('player'); // player | nade | preview
  const [who, setWho] = useState(people[0] || '');
  const [ntype, setNtype] = useState('smoke');
  const [sel, setSel] = useState(null); // {kind:'pt', nick, i} | {kind:'nade', i}
  const [history, setHistory] = useState([]);
  const svg = useRef(null);
  const drag = useRef(null);

  const commit = (next) => { setHistory((h) => [...h.slice(-30), radar]); onChange(next); };
  const undo = () => { const h = history[history.length - 1]; if (!h) return; setHistory((x) => x.slice(0, -1)); onChange(h); setSel(null); };

  const timed = useMemo(() => Object.fromEntries(Object.entries(radar.players).map(([k, v]) => [k, fillTimes(v)])), [value]);

  function toXY(e) {
    const el = svg.current;
    const pt = el.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(el.getScreenCTM().inverse());
    return { x: Math.min(1, Math.max(0, p.x / S)), y: Math.min(1, Math.max(0, p.y / S)) };
  }

  function onBgDown(e) {
    if (drag.current) return;
    const { x, y } = toXY(e);
    if (mode === 'player') {
      if (!who) return;
      const pts = [...(radar.players[who] || []), { x, y, t: null }];
      commit({ ...radar, players: { ...radar.players, [who]: pts } });
      setSel({ kind: 'pt', nick: who, i: pts.length - 1 });
    } else if (mode === 'nade') {
      const nades = [...radar.nades, { type: ntype, x, y, t: null, who: who || null }];
      commit({ ...radar, nades });
      setSel({ kind: 'nade', i: nades.length - 1 });
    }
  }

  function startDrag(e, target) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { target, moved: false, before: radar };
    setSel(target);
  }
  function onMove(e) {
    const d = drag.current;
    if (!d) return;
    d.moved = true;
    const { x, y } = toXY(e);
    if (d.target.kind === 'pt') {
      const pts = radar.players[d.target.nick].map((p, i) => (i === d.target.i ? { ...p, x, y } : p));
      onChange({ ...radar, players: { ...radar.players, [d.target.nick]: pts } });
    } else {
      onChange({ ...radar, nades: radar.nades.map((n, i) => (i === d.target.i ? { ...n, x, y } : n)) });
    }
  }
  function endDrag() {
    const d = drag.current;
    if (d?.moved) setHistory((h) => [...h.slice(-30), d.before]);
    setTimeout(() => { drag.current = null; }, 0);
  }

  const selPt = sel?.kind === 'pt' ? radar.players[sel.nick]?.[sel.i] : null;
  const selNade = sel?.kind === 'nade' ? radar.nades[sel.i] : null;
  const selTT = sel?.kind === 'pt' ? timed[sel.nick]?.[sel.i]?.tt : null;

  function setSelTime(str) {
    const v = str.trim() === '' ? null : timeSec(str);
    const t = v === -10000 ? null : v;
    if (sel?.kind === 'pt') {
      const pts = radar.players[sel.nick].map((p, i) => (i === sel.i ? { ...p, t } : p));
      onChange({ ...radar, players: { ...radar.players, [sel.nick]: pts } });
    } else if (sel?.kind === 'nade') {
      onChange({ ...radar, nades: radar.nades.map((n, i) => (i === sel.i ? { ...n, t } : n)) });
    }
  }
  function delSel() {
    if (sel?.kind === 'pt') {
      const pts = radar.players[sel.nick].filter((_, i) => i !== sel.i);
      const players = { ...radar.players };
      if (pts.length) players[sel.nick] = pts; else delete players[sel.nick];
      commit({ ...radar, players });
    } else if (sel?.kind === 'nade') {
      commit({ ...radar, nades: radar.nades.filter((_, i) => i !== sel.i) });
    }
    setSel(null);
  }
  function clearWho() {
    const players = { ...radar.players };
    delete players[who];
    commit({ ...radar, players });
    setSel(null);
  }

  return (
    <div className="re">
      <div className="seg re-modes" role="tablist">
        {[['player', 'Пути игроков'], ['nade', 'Гранаты'], ['preview', 'Просмотр']].map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} className={mode === k ? 'on' : ''} onClick={() => { setMode(k); setSel(null); }}>{t}</button>
        ))}
      </div>

      {mode === 'preview' ? (
        <RadarView map={map} radar={radar} />
      ) : (
        <>
          <div className="chips">
            {people.map((n) => (
              <button type="button" key={n} className={`chip rec${who === n ? ' on' : ''}`} style={{ '--cc': nickColor(n) }} onClick={() => setWho(n)}>
                {n}{radar.players[n] ? ` · ${radar.players[n].length}` : ''}
              </button>
            ))}
          </div>
          {mode === 'nade' && (
            <div className="chips">
              {NADE_TYPES.map((k) => (
                <button type="button" key={k} className={`chip rec${ntype === k ? ' on' : ''}`} style={{ '--cc': NADES[k].color }} onClick={() => setNtype(k)}>{NADES[k].label}</button>
              ))}
            </div>
          )}
          <p className="muted small" style={{ margin: 0 }}>
            {mode === 'player'
              ? <>Выбери игрока и кликай по радару — точки его пути по порядку. Точку можно перетащить. Время у точек необязательно: без него будет 6 сек между точками.</>
              : <>Выбери гранату и кликни, куда она падает. Кидает — выбранный игрок: без времени граната появится, когда он дойдёт до конца пути.</>}
          </p>
          <div className="re-box">
            <svg ref={svg} viewBox={`0 0 ${S} ${S}`} className="re-svg" onPointerDown={onBgDown} onPointerMove={onMove} onPointerUp={endDrag} onPointerCancel={endDrag}>
              <image href={`/maps/${map}-radar.webp`} x="0" y="0" width={S} height={S} />
              {radar.nades.map((n, i) => (
                <g key={`n${i}`} onPointerDown={(e) => startDrag(e, { kind: 'nade', i })} style={{ cursor: 'grab' }}>
                  <NadeMark n={n} x={n.x * S} y={n.y * S} />
                  {sel?.kind === 'nade' && sel.i === i && <circle cx={n.x * S} cy={n.y * S} r="36" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="6 5" />}
                </g>
              ))}
              {Object.entries(radar.players).map(([nick, pts]) => {
                const c = nickColor(nick);
                const dim = mode === 'player' && nick !== who;
                return (
                  <g key={nick} opacity={dim ? 0.4 : 1}>
                    <polyline points={pts.map((p) => `${p.x * S},${p.y * S}`).join(' ')} fill="none" stroke={c} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
                    {pts.map((p, i) => {
                      const on = sel?.kind === 'pt' && sel.nick === nick && sel.i === i;
                      return (
                        <g key={i} onPointerDown={(e) => startDrag(e, { kind: 'pt', nick, i })} style={{ cursor: 'grab' }}>
                          <circle cx={p.x * S} cy={p.y * S} r={on ? 17 : 13} fill={c} stroke={on ? '#fff' : '#0d1015'} strokeWidth="4" />
                          <text x={p.x * S} y={p.y * S + 6} textAnchor="middle" fontSize="16" fontWeight="800" fill="#0d1015" pointerEvents="none">{i + 1}</text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="re-bar">
            {(selPt || selNade) ? (
              <>
                <span className="small">
                  {selPt ? <>Точка {sel.i + 1} · <b style={{ color: nickColor(sel.nick) }}>{sel.nick}</b></> : <>{NADES[selNade.type]?.label}{selNade.who ? ` · ${selNade.who}` : ''}</>}
                </span>
                <label className="small re-t">время
                  <input key={`${sel.kind}${sel.nick || ''}${sel.i}`} defaultValue={(selPt?.t ?? selNade?.t) != null ? fmt(selPt?.t ?? selNade?.t) : ''}
                    placeholder={selTT != null ? `авто ${fmt(selTT)}` : 'авто'} onBlur={(e) => setSelTime(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} inputMode="numeric" />
                </label>
                <button type="button" className="btn ghost danger small" onClick={delSel}>Удалить</button>
              </>
            ) : <span className="muted small">Нажми на точку или гранату, чтобы задать время или удалить.</span>}
            <span style={{ flex: 1 }} />
            <button type="button" className="btn ghost small" onClick={undo} disabled={!history.length}>Отменить</button>
            {mode === 'player' && radar.players[who] && <button type="button" className="btn ghost small danger" onClick={clearWho}>Стереть путь {who}</button>}
          </div>
        </>
      )}
      <style>{`
        .re{display:grid;gap:10px}
        .re-modes{justify-self:start}
        .seg{display:inline-flex;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:4px;gap:4px}
        .seg button{appearance:none;border:0;background:transparent;color:var(--mute);font:600 14px var(--f-body);padding:8px 14px;border-radius:9px;cursor:pointer;min-height:38px}
        .seg button.on{background:var(--ink);color:var(--bg)}
        .rec{color:var(--cc)}.rec.on{background:var(--cc);border-color:var(--cc);color:#0d1015}
        .re-box{max-width:640px;width:100%;justify-self:center}
        .re-svg{width:100%;display:block;background:#0b0e12;border-radius:12px;border:1px solid var(--line);touch-action:none;cursor:crosshair;user-select:none}
        .re-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:640px;width:100%;justify-self:center}
        .re-t{display:inline-flex;gap:6px;align-items:center}.re-t input{width:90px;padding:6px 8px}
        .btn.small{min-height:32px;font-size:13px;padding:0 10px}
      `}</style>
    </div>
  );
}
