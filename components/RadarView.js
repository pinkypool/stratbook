'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { nickColor } from '@/lib/constants';
import { START, NADE_FX, bounds, posAt, nadeTime, fmt } from '@/lib/radar';

const S = 1000; // система координат SVG

// Значок гранаты на радаре
export function NadeMark({ n, x, y, k = 1, faded }) {
  const o = faded ? 0.35 : 1;
  if (n.type === 'smoke') return <g opacity={o}><circle cx={x} cy={y} r={30 * k} fill="#d6dbe2" fillOpacity=".55" stroke="#f2f4f7" strokeWidth="2" /></g>;
  if (n.type === 'molotov') return <g opacity={o}><circle cx={x} cy={y} r={20 * k} fill="#ff7a2f" fillOpacity=".55" stroke="#ffb27a" strokeWidth="2" strokeDasharray="5 4" /></g>;
  if (n.type === 'he') return <g opacity={o}><circle cx={x} cy={y} r={15 * k} fill="#7fcf6a" fillOpacity=".5" stroke="#b6f0a8" strokeWidth="2" /></g>;
  // флешка — звёздочка
  const r1 = 16 * k, r2 = 6 * k;
  const pts = Array.from({ length: 16 }, (_, i) => { const a = (Math.PI * i) / 8; const r = i % 2 ? r2 : r1; return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`; }).join(' ');
  return <polygon points={pts} fill="#fff27a" stroke="#fff" strokeWidth="1.5" opacity={o} />;
}

// Статичная картинка (для печати и превью): все пути + гранаты
export function RadarStatic({ map, radar, size = '100%' }) {
  const players = radar?.players || {};
  return (
    <svg viewBox={`0 0 ${S} ${S}`} style={{ width: size, display: 'block', background: '#0b0e12', borderRadius: 8 }}>
      <image href={`/maps/${map}-radar.webp`} x="0" y="0" width={S} height={S} />
      <defs>
        {Object.keys(players).map((nick) => (
          <marker key={nick} id={`ar-${nick}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill={nickColor(nick)} />
          </marker>
        ))}
      </defs>
      {(radar?.nades || []).map((n, i) => <NadeMark key={i} n={n} x={n.x * S} y={n.y * S} />)}
      {Object.entries(players).map(([nick, pts]) => (
        <g key={nick}>
          <polyline points={pts.map((p) => `${p.x * S},${p.y * S}`).join(' ')} fill="none" stroke={nickColor(nick)} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" markerEnd={`url(#ar-${nick})`} opacity=".9" />
          <circle cx={pts[0].x * S} cy={pts[0].y * S} r="9" fill={nickColor(nick)} stroke="#0d1015" strokeWidth="3" />
          <text x={pts[0].x * S + 12} y={pts[0].y * S - 10} fill="#fff" fontSize="26" fontWeight="800" stroke="#0d1015" strokeWidth="5" paintOrder="stroke">{nick}</text>
        </g>
      ))}
    </svg>
  );
}

// Плеер: таймер раунда идёт вниз, игроки едут по путям, гранаты появляются в свой момент
export default function RadarView({ map, radar }) {
  const { timed, end } = useMemo(() => bounds(radar), [radar]);
  const nicks = Object.keys(timed);
  const [T, setT] = useState(START);
  const [play, setPlay] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [focus, setFocus] = useState(null);
  const raf = useRef(0);
  const last = useRef(0);

  useEffect(() => {
    if (!play) return;
    last.current = performance.now();
    const tick = (now) => {
      const dt = (now - last.current) / 1000;
      last.current = now;
      setT((t) => {
        const nt = t - dt * speed;
        if (nt <= end) { setPlay(false); return end; }
        return nt;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [play, speed, end]);

  const toggle = () => {
    if (!play && T <= end + 0.1) setT(START);
    setPlay((p) => !p);
  };

  const nades = (radar?.nades || []).map((n) => ({ n, at: nadeTime(n, timed) }));

  return (
    <div className="rv">
      <div className="rv-box">
        <svg viewBox={`0 0 ${S} ${S}`} className="rv-svg" role="img" aria-label="Схема на радаре">
          <image href={`/maps/${map}-radar.webp`} x="0" y="0" width={S} height={S} />
          {/* пройденный и будущий путь */}
          {nicks.map((nick) => {
            const pts = timed[nick];
            const dim = focus && focus !== nick;
            return (
              <polyline key={nick} points={pts.map((p) => `${p.x * S},${p.y * S}`).join(' ')} fill="none"
                stroke={nickColor(nick)} strokeWidth="4" strokeDasharray="10 8" strokeLinecap="round" opacity={dim ? 0.12 : 0.45} />
            );
          })}
          {nades.map(({ n, at }, i) => {
            const fx = NADE_FX[n.type] || 2;
            if (T > at) return <g key={i} opacity=".25"><circle cx={n.x * S} cy={n.y * S} r="5" fill="#fff" /></g>;
            if (T < at - fx) return null;
            const life = (at - T) / fx; // 0 → 1
            const k = n.type === 'smoke' ? Math.min(1, 0.4 + life * 4) : n.type === 'flash' ? 1.4 - life * 0.6 : 1;
            return <NadeMark key={i} n={n} x={n.x * S} y={n.y * S} k={k} faded={focus && n.who && n.who !== focus} />;
          })}
          {nicks.map((nick) => {
            const p = posAt(timed[nick], T);
            if (!p) return null;
            const dim = focus && focus !== nick;
            return (
              <g key={nick} opacity={dim ? 0.3 : 1} transform={`translate(${p.x * S},${p.y * S})`}>
                <circle r="15" fill={nickColor(nick)} stroke="#0d1015" strokeWidth="4" />
                <text y="-22" textAnchor="middle" fill="#fff" fontSize="26" fontWeight="800" stroke="#0d1015" strokeWidth="5" paintOrder="stroke">{nick}</text>
              </g>
            );
          })}
        </svg>
        <div className="rv-clock">{fmt(T)}</div>
      </div>
      <div className="rv-ctl">
        <button className="btn pri rv-play" onClick={toggle} aria-label={play ? 'Пауза' : 'Играть'}>{play ? 'Пауза' : T <= end + 0.1 ? 'Сначала' : 'Играть'}</button>
        <input type="range" min={end} max={START} step="0.1" value={T} onChange={(e) => { setPlay(false); setT(+e.target.value); }}
          style={{ direction: 'rtl', flex: 1 }} aria-label="Время раунда" />
        <div className="chips">
          {[0.5, 1, 2].map((s) => <button key={s} className={`chip${speed === s ? ' on' : ''}`} onClick={() => setSpeed(s)}>×{s}</button>)}
        </div>
      </div>
      {nicks.length > 1 && (
        <div className="chips">
          <button className={`chip${!focus ? ' on' : ''}`} onClick={() => setFocus(null)}>Все</button>
          {nicks.map((n) => (
            <button key={n} className={`chip rvc${focus === n ? ' on' : ''}`} style={{ '--cc': nickColor(n) }} onClick={() => setFocus(focus === n ? null : n)}>{n}</button>
          ))}
        </div>
      )}
      <style>{`
        .rv{display:grid;gap:10px}
        .rv-box{position:relative;max-width:620px;width:100%;justify-self:center}
        .rv-svg{width:100%;display:block;background:#0b0e12;border-radius:12px;border:1px solid var(--line)}
        .rv-clock{position:absolute;top:10px;left:10px;font:700 26px var(--f-head);background:rgba(13,16,21,.8);padding:2px 10px;border-radius:8px;font-variant-numeric:tabular-nums}
        .rv-ctl{display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:620px;width:100%;justify-self:center}
        .rv-play{min-width:96px}
        .rvc{color:var(--cc)}.rvc.on{background:var(--cc);border-color:var(--cc);color:#0d1015}
      `}</style>
    </div>
  );
}
