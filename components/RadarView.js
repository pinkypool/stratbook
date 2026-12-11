'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { nickColor } from '@/lib/constants';
import { START, FLIGHT, NADE_FX, buildAll, normalize, posAt, traveled, fmt } from '@/lib/radar';

const S = 1000;
const pts = (arr) => arr.map((p) => `${p.x * S},${p.y * S}`).join(' ');

// Значок гранаты в точке падения
export function NadeMark({ type, x, y, k = 1, o = 1 }) {
  if (type === 'smoke') return <circle cx={x} cy={y} r={30 * k} fill="#d6dbe2" fillOpacity=".6" stroke="#f2f4f7" strokeWidth="2" opacity={o} />;
  if (type === 'molotov') return <circle cx={x} cy={y} r={22 * k} fill="#ff7a2f" fillOpacity=".55" stroke="#ffb27a" strokeWidth="2" strokeDasharray="5 4" opacity={o} />;
  if (type === 'he') return <circle cx={x} cy={y} r={16 * k} fill="#7fcf6a" fillOpacity=".5" stroke="#b6f0a8" strokeWidth="2" opacity={o} />;
  const r1 = 17 * k, r2 = 6 * k;
  const p = Array.from({ length: 16 }, (_, i) => { const a = (Math.PI * i) / 8; const r = i % 2 ? r2 : r1; return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`; }).join(' ');
  return <polygon points={p} fill="#fff27a" stroke="#fff" strokeWidth="1.5" opacity={o} />;
}

function Label({ x, y, text, color }) {
  const w = Math.min(420, 14 + text.length * 13);
  return (
    <g transform={`translate(${x},${y - 46})`}>
      <rect x={-w / 2} y="-22" width={w} height="32" rx="8" fill="#0d1015" stroke={color} strokeWidth="2" opacity=".92" />
      <text textAnchor="middle" y="0" fill="#fff" fontSize="20" fontWeight="700">{text}</text>
    </g>
  );
}

// Статичная картинка (печать, превью): пути, номера действий, гранаты
export function RadarStatic({ map, radar }) {
  const r = normalize(radar);
  return (
    <svg viewBox={`0 0 ${S} ${S}`} style={{ width: '100%', display: 'block', background: '#0b0e12', borderRadius: 8 }}>
      <image href={`/maps/${map}-radar.webp`} x="0" y="0" width={S} height={S} />
      {Object.entries(r.players).map(([nick, pl]) => {
        const c = nickColor(nick);
        const path = pl.path || [];
        if (!path.length) return null;
        const end = path[path.length - 1], pre = path[path.length - 2] || path[0];
        const ang = Math.atan2(end.y - pre.y, end.x - pre.x);
        return (
          <g key={nick}>
            {(pl.actions || []).map((a, i) => a.nade && a.tx != null && (
              <g key={`n${i}`}>
                <line x1={path[a.s].x * S} y1={path[a.s].y * S} x2={a.tx * S} y2={a.ty * S} stroke="#fff" strokeWidth="2" strokeDasharray="4 6" opacity=".7" />
                <NadeMark type={a.nade} x={a.tx * S} y={a.ty * S} />
              </g>
            ))}
            <polyline points={pts(path)} fill="none" stroke={c} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" opacity=".95" />
            <polygon points="0,-11 20,0 0,11" fill={c} transform={`translate(${end.x * S},${end.y * S}) rotate(${(ang * 180) / Math.PI})`} />
            <circle cx={path[0].x * S} cy={path[0].y * S} r="10" fill={c} stroke="#0d1015" strokeWidth="3" />
            <text x={path[0].x * S + 14} y={path[0].y * S - 12} fill="#fff" fontSize="26" fontWeight="800" stroke="#0d1015" strokeWidth="5" paintOrder="stroke">{nick}</text>
            {(pl.actions || []).map((a, i) => (
              <g key={`a${i}`} transform={`translate(${path[a.s].x * S},${path[a.s].y * S})`}>
                <circle r="13" fill="#0d1015" stroke={c} strokeWidth="3" />
                <text y="6" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">{i + 1}</text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

// Список действий под картинкой (для печати)
export function RadarLegend({ radar }) {
  const r = normalize(radar);
  const rows = Object.entries(r.players).filter(([, pl]) => (pl.actions || []).length);
  if (!rows.length) return null;
  return (
    <div className="rlg">
      {rows.map(([nick, pl]) => (
        <div key={nick}><b style={{ color: nickColor(nick) }}>{nick}</b>{' '}
          {pl.actions.map((a, i) => `${i + 1}) ${a.text || ({ smoke: 'смок', flash: 'флешка', molotov: 'молик', he: 'HE' }[a.nade] || 'действие')}`).join('  ')}</div>
      ))}
    </div>
  );
}

// Плеер
export default function RadarView({ map, radar }) {
  const { players, end } = useMemo(() => buildAll(radar), [radar]);
  const nicks = Object.keys(players);
  const [T, setT] = useState(START);
  const [play, setPlay] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [focus, setFocus] = useState(null);
  const raf = useRef(0);
  const last = useRef(0);
  const Tref = useRef(START);
  Tref.current = T;

  useEffect(() => {
    if (!play) return;
    last.current = performance.now();
    const tick = (now) => {
      const dt = (now - last.current) / 1000;
      last.current = now;
      const nt = Tref.current - dt * speed;
      if (nt <= end) { setT(end); setPlay(false); return; }
      setT(nt);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [play, speed, end]);

  const toggle = () => {
    if (!play && T <= end + 0.1) setT(START);
    setPlay((p) => !p);
  };

  return (
    <div className="rv">
      <div className="rv-box">
        <svg viewBox={`0 0 ${S} ${S}`} className="rv-svg" role="img" aria-label="Схема на радаре">
          <image href={`/maps/${map}-radar.webp`} x="0" y="0" width={S} height={S} />
          {nicks.map((nick) => {
            const b = players[nick];
            const dim = focus && focus !== nick;
            const c = nickColor(nick);
            return (
              <g key={nick} opacity={dim ? 0.2 : 1}>
                <polyline points={pts(b.path)} fill="none" stroke={c} strokeWidth="4" strokeDasharray="10 9" strokeLinecap="round" opacity=".35" />
                <polyline points={pts(traveled(b, T))} fill="none" stroke={c} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" opacity=".9" />
              </g>
            );
          })}
          {/* гранаты: полёт и эффект */}
          {nicks.flatMap((nick) => {
            const b = players[nick];
            const dim = focus && focus !== nick;
            return (b.pl.actions || []).map((a, k) => {
              if (!a.nade || a.tx == null || b.times[k] === undefined) return null;
              const t0 = b.times[k];
              const from = b.path[a.s];
              const fx = NADE_FX[a.nade] || 1;
              if (T > t0) return null;
              if (T > t0 - FLIGHT) {
                const q = (t0 - T) / FLIGHT;
                const x = (from.x + (a.tx - from.x) * q) * S, y = (from.y + (a.ty - from.y) * q) * S;
                return (
                  <g key={`${nick}${k}`} opacity={dim ? 0.3 : 1}>
                    <line x1={from.x * S} y1={from.y * S} x2={x} y2={y} stroke="#fff" strokeWidth="2" strokeDasharray="4 6" opacity=".6" />
                    <circle cx={x} cy={y} r="7" fill="#fff" />
                  </g>
                );
              }
              const life = (t0 - FLIGHT - T) / fx;
              if (life > 1) return <circle key={`${nick}${k}`} cx={a.tx * S} cy={a.ty * S} r="5" fill="#fff" opacity=".25" />;
              const kk = a.nade === 'smoke' ? Math.min(1, 0.35 + life * 5) : a.nade === 'flash' ? 1.5 - life * 0.7 : 1;
              return <NadeMark key={`${nick}${k}`} type={a.nade} x={a.tx * S} y={a.ty * S} k={kk} o={dim ? 0.3 : 1} />;
            });
          })}
          {nicks.map((nick) => {
            const b = players[nick];
            const p = posAt(b, T);
            if (!p) return null;
            const c = nickColor(nick);
            const dim = focus && focus !== nick;
            // подпись действия — пока игрок стоит в точке и чуть после
            const act = (b.pl.actions || []).map((a, k) => ({ a, t: b.times[k] })).find(({ a, t }) => t !== undefined && T <= t + 0.05 && T >= t - Math.max(2.5, (a.wait ?? 1) + 1));
            return (
              <g key={nick} opacity={dim ? 0.3 : 1}>
                <g transform={`translate(${p.x * S},${p.y * S})`}>
                  <circle r="15" fill={c} stroke="#0d1015" strokeWidth="4" />
                  <text y="-22" textAnchor="middle" fill="#fff" fontSize="24" fontWeight="800" stroke="#0d1015" strokeWidth="5" paintOrder="stroke">{nick}</text>
                </g>
                {act && (act.a.text || act.a.nade) && <Label x={p.x * S} y={p.y * S - 18} color={c} text={act.a.text || { smoke: 'смок', flash: 'флешка', molotov: 'молик', he: 'HE' }[act.a.nade]} />}
              </g>
            );
          })}
        </svg>
        <div className="rv-clock">{fmt(T)}</div>
      </div>
      <div className="rv-ctl">
        <button className="btn pri rv-play" onClick={toggle}>{play ? 'Пауза' : T <= end + 0.1 ? 'Сначала' : 'Играть'}</button>
        <input type="range" min={end} max={START} step="0.1" value={T} onChange={(e) => { setPlay(false); setT(+e.target.value); }}
          style={{ direction: 'rtl', flex: 1 }} aria-label="Время раунда" />
        <div className="chips">
          {[0.5, 1, 2].map((s) => <button key={s} className={`chip${speed === s ? ' on' : ''}`} onClick={() => setSpeed(s)}>×{s}</button>)}
        </div>
      </div>
      {nicks.length > 1 && (
        <div className="chips rv-f">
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
        .rv-ctl,.rv-f{max-width:620px;width:100%;justify-self:center}
        .rv-ctl{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
        .rv-play{min-width:96px}
        .rvc{color:var(--cc)}.rvc.on{background:var(--cc);border-color:var(--cc);color:#0d1015}
      `}</style>
    </div>
  );
}
