'use client';
import { useState } from 'react';
import Link from 'next/link';
import { NADES, STRAT_KINDS, ECONOMY, sortTimeline, whoList } from '@/lib/constants';
import { mediaUrl } from '@/lib/upload';
import { RadarStatic, RadarLegend } from './RadarView';

function NadeBlock({ l, mediaBase, withShots, who, num }) {
  return (
    <div className="pblock pnade">
      <h3>{num && <span className="pnum">Г{num}</span>}<span className="pd" style={{ background: NADES[l.nade]?.color }} />{NADES[l.nade]?.label}: {l.title}
        {l.throw_type && <span className="pk">{l.throw_type}</span>}
        {who?.length > 0 && <span className="pk">кидает: {who.join(', ')}</span>}</h3>
      {withShots ? (
        <div className="pshots">
          {[['pos_img', 'pos_note', 'Где встать'], ['aim_img', 'aim_note', 'Куда целиться'], ['result_img', 'result_note', 'Результат']].map(([img, note, lab]) => (
            <figure key={img}>
              {l[img] ? <img src={mediaUrl(mediaBase, l[img])} alt={lab} /> : <div className="pno">—</div>}
              <figcaption><b>{lab}</b>{l[note] ? `: ${l[note]}` : ''}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="small" style={{ margin: 0 }}>
          {[l.pos_note && `Встать: ${l.pos_note}`, l.aim_note && `Цель: ${l.aim_note}`, l.result_note && `Итог: ${l.result_note}`].filter(Boolean).join(' · ')}
        </p>
      )}
      {l.description && <p className="pre">{l.description}</p>}
    </div>
  );
}

// Версия для печати на A4 / сохранения в PDF (Ctrl+P → «Сохранить как PDF»)
export default function PrintBook({ map, lineups, strats, mediaBase }) {
  const [side, setSide] = useState('all');
  const [withStrats, setWithStrats] = useState(true);
  const [withNades, setWithNades] = useState(true);
  const [withAll, setWithAll] = useState(false);
  const [withShots, setWithShots] = useState(true);
  const [newPage, setNewPage] = useState(true);
  const okSide = (s) => side === 'all' || s === side || s === 'ANY';
  const S = strats.filter((s) => okSide(s.side));
  const L = lineups.filter((l) => okSide(l.side));
  const byId = Object.fromEntries(lineups.map((l) => [l.id, l]));
  const sides = side === 'all' ? ['T', 'CT'] : [side];
  const date = new Date().toLocaleDateString('ru-RU');

  return (
    <div className="pb">
      <div className="pb-tools no-print">
        <Link href={`/map/${map.id}`} className="btn">← Назад</Link>
        <div className="chips">
          {[['all', 'T + CT'], ['T', 'Только T'], ['CT', 'Только CT']].map(([v, t]) => (
            <button key={v} className={`chip${side === v ? ' on' : ''}`} onClick={() => setSide(v)}>{t}</button>
          ))}
        </div>
        <label className="ck"><input type="checkbox" checked={withStrats} onChange={(e) => setWithStrats(e.target.checked)} /> Стратки</label>
        <label className="ck"><input type="checkbox" checked={withNades} onChange={(e) => setWithNades(e.target.checked)} /> Гранаты под стратами</label>
        <label className="ck"><input type="checkbox" checked={withAll} onChange={(e) => setWithAll(e.target.checked)} /> Все гранаты отдельно</label>
        <label className="ck"><input type="checkbox" checked={withShots} onChange={(e) => setWithShots(e.target.checked)} /> Скрины</label>
        <label className="ck"><input type="checkbox" checked={newPage} onChange={(e) => setNewPage(e.target.checked)} /> Каждая страта с новой страницы</label>
        <span style={{ flex: 1 }} />
        <button className="btn pri" onClick={() => window.print()}>Печать / сохранить PDF</button>
      </div>

      <article className="sheet">
        <header className="ph">
          <img src="/logo.png" alt="DNK" className="plogo" />
          <div>
            <h1>{map.name}</h1>
            <div className="pmeta">Стратбук DNK · {side === 'all' ? 'T и CT' : side} · {date}</div>
          </div>
        </header>

        {withStrats && sides.map((sd) => {
          const ecoOrder = Object.keys(ECONOMY);
          const list = S.filter((s) => s.side === sd).sort((a, b) => ecoOrder.indexOf(a.economy || 'buy') - ecoOrder.indexOf(b.economy || 'buy'));
          if (!list.length) return null;
          return (
            <section key={sd}>
              <h2 className={`ps ps-${sd}`}>{sd} · стратки</h2>
              {list.map((s, si) => {
                const tl = sortTimeline(s.timeline);
                const ids = [...new Set([...tl.map((x) => x.lineup_id).filter(Boolean), ...(s.lineup_ids || [])])];
                const ns = ids.map((id) => byId[id]).filter(Boolean);
                const num = Object.fromEntries(ns.map((l, i) => [l.id, i + 1]));
                return (
                  <div key={s.id} className={`pstrat ps-b-${sd}${newPage && (si > 0) ? ' pnew' : ''}`}>
                    <div className={`pst-h pst-${sd}`}>
                      <span className="pst-n">{sd} · {si + 1}</span>
                      <span className="pst-name">{s.name}</span>
                      <span className="pst-tags">{ECONOMY[s.economy || 'buy']?.label} · {STRAT_KINDS[s.kind] || s.kind}</span>
                    </div>
                    <div className="pst-b">
                      {(Object.keys(s.radar?.players || {}).length > 0 || (s.radar?.nades || []).length > 0) ? (
                        <div className="prad">
                          <div className="prad-img"><RadarStatic map={map.id} radar={s.radar} /><RadarLegend radar={s.radar} /></div>
                          {s.plan && <div className="psec"><div className="psec-h">План</div><p className="pre">{s.plan}</p></div>}
                        </div>
                      ) : s.plan && <div className="psec"><div className="psec-h">План</div><p className="pre">{s.plan}</p></div>}
                      {tl.length > 0 && (
                        <div className="psec">
                          <div className="psec-h">Тайминги</div>
                          <table className="ptl">
                            <thead><tr><th>Время</th><th>Игрок</th><th>Действие</th><th>Граната</th></tr></thead>
                            <tbody>
                              {tl.map((x, i) => {
                                const first = !(i > 0 && x.g && tl[i - 1].g === x.g);
                                const l = x.lineup_id && byId[x.lineup_id];
                                return (
                                  <tr key={i} className={first && i > 0 ? 'pstep' : ''}>
                                    <td className="pt">{first ? (x.t || '—') : ''}</td>
                                    <td><b>{whoList(x).join(', ') || 'все'}</b></td>
                                    <td>{x.action}</td>
                                    <td>{l ? <><b>Г{num[l.id]}</b> {NADES[l.nade]?.label}: {l.title}</> : ''}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {s.roles && <div className="psec"><div className="psec-h">Роли</div><p className="pre">{s.roles}</p></div>}
                      {withNades && ns.length > 0 && (
                        <div className="psec">
                          <div className="psec-h">Гранаты этой страты · {ns.length}</div>
                          {ns.map((l) => (
                            <NadeBlock key={l.id} l={l} num={num[l.id]} mediaBase={mediaBase} withShots={withShots}
                              who={[...new Set(tl.filter((x) => x.lineup_id === l.id).flatMap(whoList))]} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          );
        })}

        {(withAll || !withStrats) && sides.map((sd) => {
          const list = L.filter((l) => l.side === sd || (sd === sides[0] && l.side === 'ANY'));
          if (!list.length) return null;
          return (
            <section key={`n${sd}`} className="pall">
              <h2 className={`ps ps-${sd}`}>{sd} · все гранаты карты</h2>
              {list.map((l) => <NadeBlock key={l.id} l={l} mediaBase={mediaBase} withShots={withShots} />)}
            </section>
          );
        })}
        {!S.length && !L.length && <p>На этой карте пока пусто.</p>}
      </article>

      <style>{`
        .pb{min-height:100vh;padding:16px}
        .pb-tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:900px;margin:0 auto 16px}
        .ck{display:inline-flex;gap:6px;align-items:center;font-weight:600;cursor:pointer}.ck input{width:18px;height:18px}
        .sheet{background:#fff;color:#111;max-width:900px;margin:0 auto;padding:32px 36px;border-radius:8px;font-size:12pt;line-height:1.45}
        .ph{display:flex;gap:18px;align-items:center;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:16px}
        .plogo{height:46px;filter:invert(1)}
        .sheet h1{font-size:30pt;margin:0}
        .pmeta{color:#555}
        .ps{font-size:17pt;margin:22px 0 10px;padding:4px 10px;border-radius:4px;color:#fff}
        .ps-T{background:#d9701a}.ps-CT{background:#2f78c4}
        .pblock{border:1px solid #ccc;border-radius:6px;padding:10px 12px;margin-bottom:10px}
        .pnade{break-inside:avoid}
        .pstrat{border:2px solid #222;border-radius:8px;margin:0 0 22px;overflow:hidden}
        .pnew{break-before:page}
        .pst-h{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;padding:8px 12px;color:#fff}
        .pst-T{background:#d9701a}.pst-CT{background:#2f78c4}
        .ps-b-T{border-color:#d9701a}.ps-b-CT{border-color:#2f78c4}
        .pst-n{font-weight:800;font-size:11pt;background:rgba(0,0,0,.25);padding:1px 8px;border-radius:4px}
        .pst-name{font-weight:800;font-size:16pt;flex:1}
        .pst-tags{font-size:10pt;font-weight:600;opacity:.95}
        .pst-b{padding:10px 12px;display:grid;gap:12px}
        .prad{display:grid;grid-template-columns:62% minmax(0,1fr);gap:12px;align-items:start;break-inside:avoid}
        .prad-img svg{border-radius:6px}
        .rlg{font-size:9.5pt;margin-top:4px;display:grid;gap:2px}
        .rlg b{-webkit-print-color-adjust:exact;print-color-adjust:exact}
        .psec{display:grid;gap:6px}
        .psec-h{font-weight:800;font-size:10pt;text-transform:none;color:#333;border-bottom:1.5px solid #333;padding-bottom:2px}
        .ptl tr.pstep td{border-top:1.5px solid #888}
        .pnum{background:#111;color:#fff;font-size:9.5pt;font-weight:800;padding:1px 6px;border-radius:4px}
        .psn{margin-top:8px;padding-top:6px;border-top:1px dashed #bbb}
        .psn-h{font-weight:700;font-size:10pt;color:#555;margin-bottom:6px}
        .psn .pnade{border-color:#ddd;background:#fafafa}
        .pall{break-before:page}
        .pblock h3{font-size:13pt;margin:0 0 6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
        .pk{font:600 9.5pt var(--f-body);color:#444;border:1px solid #bbb;border-radius:4px;padding:1px 6px}
        .pd{width:11px;height:11px;border-radius:50%;border:1px solid #888;display:inline-block}
        .ptl{width:100%;border-collapse:collapse;font-size:11pt;margin:4px 0}
        .ptl th{text-align:left;border-bottom:1.5px solid #111;padding:3px 6px;font-size:9.5pt;color:#444}
        .ptl td{border-bottom:1px solid #ddd;padding:3px 6px;vertical-align:top}
        .pt{font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;width:56px}
        .pshots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
        .pshots figure{margin:0}
        .pshots img,.pno{width:100%;aspect-ratio:16/9;object-fit:cover;border:1px solid #bbb;border-radius:4px;display:grid;place-items:center;color:#999}
        .pshots figcaption{font-size:10pt;margin-top:3px}
        .sheet .pre{white-space:pre-wrap;margin:6px 0 0}
        @media print{
          @page{size:A4;margin:12mm}
          html,body{background:#fff!important}
          .no-print{display:none!important}
          .pb{padding:0}
          .sheet{max-width:none;padding:0;border-radius:0}
          .ps{-webkit-print-color-adjust:exact;print-color-adjust:exact}
          .pst-h,.pnum{-webkit-print-color-adjust:exact;print-color-adjust:exact}
          .pd{-webkit-print-color-adjust:exact;print-color-adjust:exact}
        }
        @media(max-width:600px){.sheet{padding:18px 14px}.pshots{grid-template-columns:minmax(0,1fr)}}
      `}</style>
    </div>
  );
}
