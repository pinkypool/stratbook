'use client';
import { useRef, useState } from 'react';
import { NADES, nickColor, timeSec } from '@/lib/constants';
import { normalize, simplify, nearestOnPath, fmt, START } from '@/lib/radar';
import RadarView, { NadeMark } from './RadarView';

const S = 1000;
const NADE_TYPES = ['smoke', 'flash', 'molotov', 'he'];
const pts = (arr) => arr.map((p) => `${p.x * S},${p.y * S}`).join(' ');

// Рисуешь путь мышкой → кликаешь по пути, где действие → пишешь, что делает; граната — ещё клик, куда летит
export default function RadarEditor({ map, value, onChange, people }) {
  const radar = normalize(value);
  const P = radar.players;
  const [mode, setMode] = useState('path'); // path | action | preview
  const [who, setWho] = useState(people.find((n) => P[n]) || people[0] || '');
  const [sel, setSel] = useState(null); // индекс действия выбранного игрока
  const [aim, setAim] = useState(false); // ждём клик «куда летит граната»
  const [hist, setHist] = useState([]);
  const svg = useRef(null);
  const stroke = useRef(null);
  const [live, setLive] = useState(null); // рисуемая сейчас линия

  const me = P[who] || { path: [], start: null, actions: [] };
  const emit = (players) => onChange({ v: 2, players });
  const commit = (players) => { setHist((h) => [...h.slice(-30), radar.players]); emit(players); };
  const setMe = (patch, save = true) => {
    const players = { ...P, [who]: { ...me, ...patch } };
    save ? commit(players) : emit(players);
  };
  const undo = () => { const h = hist[hist.length - 1]; if (!h) return; setHist((x) => x.slice(0, -1)); emit(h); setSel(null); setAim(false); };

  function toXY(e) {
    const el = svg.current;
    const pt = el.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(el.getScreenCTM().inverse());
    return { x: Math.min(1, Math.max(0, p.x / S)), y: Math.min(1, Math.max(0, p.y / S)) };
  }

  function down(e) {
    if (!who) return;
    const p = toXY(e);
    if (mode === 'path') {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const lastPt = me.path[me.path.length - 1];
      const cont = lastPt && Math.hypot(lastPt.x - p.x, lastPt.y - p.y) < 0.03;
      stroke.current = { cont, pts: cont ? [lastPt] : [p] };
      setLive(stroke.current.pts);
      return;
    }
    if (mode === 'action') {
      if (aim && sel !== null) {
        const actions = me.actions.map((a, i) => (i === sel ? { ...a, tx: p.x, ty: p.y } : a));
        setMe({ actions });
        setAim(false);
        return;
      }
      if (!me.path.length) return;
      const n = nearestOnPath(me.path, p.x, p.y);
      if (n.d > 0.06) return;
      const actions = [...me.actions, { s: n.i, text: '', nade: null, tx: null, ty: null, wait: null }];
      setMe({ actions });
      setSel(actions.length - 1);
    }
  }
  function move(e) {
    const st = stroke.current;
    if (!st) return;
    const p = toXY(e);
    const l = st.pts[st.pts.length - 1];
    if (Math.hypot(l.x - p.x, l.y - p.y) > 0.004) { st.pts = [...st.pts, p]; setLive(st.pts); }
  }
  function up() {
    const st = stroke.current;
    stroke.current = null;
    setLive(null);
    if (!st || st.pts.length < 2) return;
    const part = simplify(st.pts);
    if (st.cont) setMe({ path: [...me.path, ...part.slice(1)] });
    else setMe({ path: part, actions: [] });
    setSel(null);
  }

  const act = sel !== null ? me.actions[sel] : null;
  const setAct = (patch, save = false) => setMe({ actions: me.actions.map((a, i) => (i === sel ? { ...a, ...patch } : a)) }, save);
  const delAct = () => { setMe({ actions: me.actions.filter((_, i) => i !== sel) }); setSel(null); setAim(false); };
  const clearMe = () => { const players = { ...P }; delete players[who]; commit(players); setSel(null); };

  const hint = mode === 'path'
    ? (me.path.length ? 'Зажми и веди — нарисуешь путь заново. Начни от конца линии — продолжишь её.' : 'Зажми кнопку мыши на спавне и веди линию, как пойдёт игрок.')
    : aim ? 'Теперь кликни, куда летит граната.'
      : me.path.length ? 'Кликни по линии пути там, где игрок что-то делает.' : 'Сначала нарисуй путь этого игрока.';

  return (
    <div className="re">
      <div className="seg" role="tablist">
        {[['path', '1. Путь'], ['action', '2. Действия'], ['preview', 'Просмотр']].map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} className={mode === k ? 'on' : ''} onClick={() => { setMode(k); setAim(false); }}>{t}</button>
        ))}
      </div>

      {mode === 'preview' ? <RadarView map={map} radar={radar} /> : (
        <>
          <div className="chips">
            {people.map((n) => (
              <button type="button" key={n} className={`chip rec${who === n ? ' on' : ''}`} style={{ '--cc': nickColor(n) }}
                onClick={() => { setWho(n); setSel(null); setAim(false); }}>
                {n}{P[n] ? ' •' : ''}
              </button>
            ))}
          </div>
          <div className={`re-hint${aim ? ' aim' : ''}`}>{hint}</div>
          <div className="re-box">
            <svg ref={svg} viewBox={`0 0 ${S} ${S}`} className={`re-svg m-${mode}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              <image href={`/maps/${map}-radar.webp`} x="0" y="0" width={S} height={S} />
              {Object.entries(P).map(([nick, pl]) => {
                const c = nickColor(nick);
                const mine = nick === who;
                return (
                  <g key={nick} opacity={mine ? 1 : 0.3} pointerEvents="none">
                    {(pl.actions || []).map((a, i) => a.nade && a.tx != null && (
                      <g key={`n${i}`}>
                        <line x1={pl.path[a.s].x * S} y1={pl.path[a.s].y * S} x2={a.tx * S} y2={a.ty * S} stroke="#fff" strokeWidth="2" strokeDasharray="4 6" />
                        <NadeMark type={a.nade} x={a.tx * S} y={a.ty * S} />
                      </g>
                    ))}
                    <polyline points={pts(pl.path)} fill="none" stroke={c} strokeWidth={mine ? 7 : 5} strokeLinejoin="round" strokeLinecap="round" />
                    <circle cx={pl.path[0].x * S} cy={pl.path[0].y * S} r="10" fill={c} stroke="#0d1015" strokeWidth="3" />
                    {mine && mode === 'path' && <circle cx={pl.path[pl.path.length - 1].x * S} cy={pl.path[pl.path.length - 1].y * S} r="30" fill="none" stroke={c} strokeWidth="2" strokeDasharray="5 5" />}
                    {(pl.actions || []).map((a, i) => (
                      <g key={`a${i}`} transform={`translate(${pl.path[a.s].x * S},${pl.path[a.s].y * S})`}>
                        <circle r={mine && sel === i ? 18 : 14} fill="#0d1015" stroke={mine && sel === i ? '#fff' : c} strokeWidth="3" />
                        <text y="6" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">{i + 1}</text>
                      </g>
                    ))}
                  </g>
                );
              })}
              {/* выбор действия кликом по номеру */}
              {mode === 'action' && !aim && me.actions.map((a, i) => (
                <circle key={i} cx={me.path[a.s].x * S} cy={me.path[a.s].y * S} r="20" fill="transparent" style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => { e.stopPropagation(); setSel(i); }} />
              ))}
              {live && <polyline points={pts(live)} fill="none" stroke={nickColor(who)} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" pointerEvents="none" />}
            </svg>
          </div>

          {mode === 'action' && act && (
            <div className="card re-act">
              <div className="re-act-h"><b>Действие {sel + 1}</b> <span className="muted small">· {who}</span><span style={{ flex: 1 }} />
                <button type="button" className="btn ghost danger small" onClick={delAct}>Удалить</button></div>
              <input value={act.text || ''} onChange={(e) => setAct({ text: e.target.value })} onBlur={() => setAct({}, true)}
                placeholder="что делает: кинул смок окно / ждёт / пикает коннектор" autoFocus />
              <div className="chips">
                <button type="button" className={`chip${!act.nade ? ' on' : ''}`} onClick={() => { setAct({ nade: null, tx: null, ty: null }, true); setAim(false); }}>без гранаты</button>
                {NADE_TYPES.map((k) => (
                  <button type="button" key={k} className={`chip rec${act.nade === k ? ' on' : ''}`} style={{ '--cc': NADES[k].color }}
                    onClick={() => { setAct({ nade: k }, true); if (act.tx == null) setAim(true); }}>{NADES[k].label}</button>
                ))}
              </div>
              {act.nade && (
                <button type="button" className={`btn small${aim ? ' pri' : ''}`} style={{ justifySelf: 'start' }} onClick={() => setAim(!aim)}>
                  {aim ? 'Кликни на радаре, куда летит…' : act.tx != null ? 'Поменять, куда летит' : 'Указать, куда летит'}
                </button>
              )}
              <label className="small re-w">стоит в этой точке
                <input type="number" min="0" max="60" step="0.5" value={act.wait ?? ''} placeholder={act.nade ? '1' : '0.5'}
                  onChange={(e) => setAct({ wait: e.target.value === '' ? null : +e.target.value })} onBlur={() => setAct({}, true)} /> сек
              </label>
            </div>
          )}

          <div className="re-bar">
            {P[who] && (
              <label className="small re-w">{who} выходит в
                <input key={who} defaultValue={me.start != null ? fmt(me.start) : ''} placeholder={fmt(START)} inputMode="numeric"
                  onBlur={(e) => { const v = e.target.value.trim(); const t = v ? timeSec(v) : null; setMe({ start: t === -10000 ? null : t }); }}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
              </label>
            )}
            <span style={{ flex: 1 }} />
            <button type="button" className="btn ghost small" onClick={undo} disabled={!hist.length}>Отменить</button>
            {P[who] && <button type="button" className="btn ghost small danger" onClick={clearMe}>Стереть {who}</button>}
          </div>
        </>
      )}
      <style>{`
        .re{display:grid;gap:10px}
        .seg{display:inline-flex;justify-self:start;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:4px;gap:4px}
        .seg button{appearance:none;border:0;background:transparent;color:var(--mute);font:600 14px var(--f-body);padding:8px 14px;border-radius:9px;cursor:pointer;min-height:38px}
        .seg button.on{background:var(--ink);color:var(--bg)}
        .rec{color:var(--cc)}.rec.on{background:var(--cc);border-color:var(--cc);color:#0d1015}
        .re-hint{font-size:14px;color:var(--mute)}.re-hint.aim{color:#f2e46b;font-weight:700}
        .re-box{max-width:640px;width:100%;justify-self:center}
        .re-svg{width:100%;display:block;background:#0b0e12;border-radius:12px;border:1px solid var(--line);touch-action:none;user-select:none}
        .re-svg.m-path{cursor:crosshair}.re-svg.m-action{cursor:pointer}
        .re-act{padding:12px;display:grid;gap:8px;max-width:640px;width:100%;justify-self:center}
        .re-act-h{display:flex;align-items:center;gap:6px}
        .re-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:640px;width:100%;justify-self:center}
        .re-w{display:inline-flex;gap:6px;align-items:center}.re-w input{width:80px;padding:6px 8px}
        .btn.small{min-height:32px;font-size:13px;padding:0 10px}
      `}</style>
    </div>
  );
}
