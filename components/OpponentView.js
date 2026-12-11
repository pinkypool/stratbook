'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from './Modal';
import OpponentForm from './OpponentForm';
import MoveForm from './MoveForm';
import { EditOverview, EditPool, EditMatch, EditPositions } from './OppEditors';
import { Shot, Video } from './Media';
import { MAPS, MOVE_KINDS, POOL_STATUS, mapById, mapRecord } from '@/lib/constants';

const mapName = (id) => (id === 'any' ? 'Любая карта' : mapById(id)?.name || id);
const RES = { W: { t: 'W', c: '#7fcf6a' }, L: { t: 'L', c: '#ff5a5a' }, D: { t: 'D', c: '#8d98a8' } };

function daysTo(date) {
  if (!date) return null;
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d) - t) / 86400000);
}
function fmtDate(date) {
  if (!date) return '';
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}
function Block({ title, children, empty, accent }) {
  return (
    <section className={`card ob${accent ? ' ob-acc' : ''}`}>
      <h3>{title}</h3>
      {children ? <div className="pre">{children}</div> : <div className="muted small">{empty || 'не заполнено'}</div>}
    </section>
  );
}

function StratCard({ x, onOpen }) {
  const ct = x.side === 'CT';
  return (
    <button className={`card mcard mc-${ct ? 'CT' : 'T'}`} onClick={() => onOpen(x)}>
      <div className="ltags">
        <span className={`tag side-${ct ? 'CT' : 'T'}`}>их {ct ? 'CT' : 'T'}</span>
        <span className="tag">{MOVE_KINDS[x.kind] || x.kind}</span>
        {(x.players || []).map((n) => <span key={n} className="tag">{n}</span>)}
        {x.video && <span className="tag">▶</span>}
      </div>
      <h3>{x.title}</h3>
      {x.when_text && <div className="muted small">{x.when_text}</div>}
      {x.what && <div className="small clamp2">{x.what}</div>}
      {x.counter && <div className={`small cnt cnt-${ct ? 'CT' : 'T'}`}><b>{ct ? '⚔ Как ломать:' : '🛡 Как дефать:'}</b> {x.counter}</div>}
    </button>
  );
}

function TwoSides({ list, onOpen, onAdd }) {
  const T = list.filter((x) => x.side !== 'CT');
  const C = list.filter((x) => x.side === 'CT');
  return (
    <div className="two">
      <div className="col">
        <div className="col-h side-T">Их T → мы дефаем <button className="btn ghost small" onClick={() => onAdd('T')}>+ страта</button></div>
        {T.length ? T.map((x) => <StratCard key={x.id} x={x} onOpen={onOpen} />) : <div className="muted small">пока нет</div>}
      </div>
      <div className="col">
        <div className="col-h side-CT">Их CT → мы ломаем <button className="btn ghost small" onClick={() => onAdd('CT')}>+ страта</button></div>
        {C.length ? C.map((x) => <StratCard key={x.id} x={x} onOpen={onOpen} />) : <div className="muted small">пока нет</div>}
      </div>
    </div>
  );
}

export default function OpponentView({ opp, moves, error, mediaBase }) {
  const router = useRouter();
  const p = opp.profile || {};
  const matches = p.matches || [];
  const rec = mapRecord(matches);
  const [tab, setTab] = useState('overview');
  const [map, setMap] = useState('all');
  const [player, setPlayer] = useState('all');
  const [view, setView] = useState(null);
  const [pmap, setPmap] = useState(null);
  const [edit, setEdit] = useState(null); // {type, item?, index?}

  useEffect(() => { try { const t = sessionStorage.getItem(`otab:${opp.id}`); if (t) setTab(t); } catch {} }, [opp.id]);
  const pickTab = (t) => { setTab(t); try { sessionStorage.setItem(`otab:${opp.id}`, t); } catch {} };
  const goMoves = (patch) => { setMap(patch.map ?? 'all'); setPlayer(patch.player ?? 'all'); pickTab('moves'); };

  const shown = moves.filter((x) =>
    (map === 'all' || x.map === map || x.map === 'any') &&
    (player === 'all' || (x.players || []).includes(player)));
  const groups = {};
  shown.forEach((x) => { (groups[x.map] ||= []).push(x); });
  const order = ['any', ...MAPS.map((m) => m.id)].filter((k) => groups[k]);
  const movesBy = (fn) => moves.filter(fn).length;

  const wins = matches.filter((m) => m.result === 'W').length;
  const losses = matches.filter((m) => m.result === 'L').length;
  const last5 = matches.slice(0, 5);
  const statusOf = (id) => p.map_pool?.[id]?.status || 'unknown';
  const perma = MAPS.filter((m) => statusOf(m.id) === 'permaban');
  const best = MAPS.filter((m) => ['comfort', 'pick'].includes(statusOf(m.id)));
  const dl = daysTo(p.next_match?.date);

  function done() { setEdit(null); setView(null); router.refresh(); }
  async function del(url, what, after) {
    if (!window.confirm(`Удалить ${what}? Это нельзя отменить.`)) return;
    const r = await fetch(url, { method: 'DELETE' });
    if (r.ok) after();
  }

  return (
    <main className="wrap" style={{ padding: '24px 0 70px' }}>
      <section className="card ohead">
        <div className="oh-top">
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1>{opp.name} {opp.tag && <span className="muted" style={{ fontSize: '.55em' }}>[{opp.tag}]</span>}</h1>
            {p.style?.length > 0 && <div className="ltags" style={{ marginTop: 8 }}>{p.style.slice(0, 6).map((t) => <span key={t} className="tag">{t}</span>)}</div>}
          </div>
          {opp.link && <a className="btn ghost" href={opp.link} target="_blank" rel="noreferrer">Профиль ↗</a>}
          <button className="btn" onClick={() => setEdit({ type: 'opp' })}>Состав и название</button>
        </div>
        <div className="kpis">
          <div className="kpi">
            <span className="muted small">Следующий матч</span>
            {p.next_match?.date ? (
              <b>{fmtDate(p.next_match.date)} {p.next_match.format && <span className="tag">{p.next_match.format.toUpperCase()}</span>}
                <span className="small muted"> {dl === 0 ? 'сегодня' : dl > 0 ? `через ${dl} дн.` : 'прошёл'}</span></b>
            ) : <button className="btn ghost small" onClick={() => setEdit({ type: 'overview' })}>указать</button>}
            {p.next_match?.event && <span className="small muted">{p.next_match.event}</span>}
          </div>
          <div className="kpi">
            <span className="muted small">Форма · {wins}W {losses}L</span>
            <div className="form">{last5.length ? last5.map((m, i) => <span key={i} style={{ background: RES[m.result]?.c || '#4a5566' }} title={`${m.vs || ''} ${m.score || ''}`}>{RES[m.result]?.t || '?'}</span>) : <span className="muted small">нет матчей</span>}</div>
          </div>
          <div className="kpi">
            <span className="muted small">Пермабан</span>
            <b>{perma.map((m) => m.name).join(', ') || '—'}</b>
          </div>
          <div className="kpi">
            <span className="muted small">Их карты</span>
            <b>{best.map((m) => m.name).join(', ') || '—'}</b>
          </div>
        </div>
      </section>

      <div className="seg otabs" role="tablist">
        {[['overview', 'Обзор'], ['maps', 'Карты и вето'], ['moves', `Их страты ${moves.length}`], ['matches', `Матчи ${matches.length}`]].map(([k, t]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => pickTab(k)}>{t}</button>
        ))}
      </div>
      {error && <p className="err">Ошибка базы: {error}</p>}

      {tab === 'overview' && (
        <div className="ov">
          <div className="ov-act"><button className="btn pri" onClick={() => setEdit({ type: 'overview' })}>Редактировать обзор</button></div>
          <Block title="🎯 План на игру" accent empty="Как будем их обыгрывать — пики, стартовые расстановки, на что давить.">{p.gameplan}</Block>
          <div className="grid2">
            <Block title="Сильные стороны">{p.strengths}</Block>
            <Block title="Слабые места">{p.weaknesses}</Block>
          </div>
          <div className="grid2">
            <Block title="Пистолетка за T">{p.pistol_t}</Block>
            <Block title="Пистолетка за CT">{p.pistol_ct}</Block>
          </div>
          <div className="grid2">
            <Block title="Экономика">{p.economy}</Block>
            <Block title="Таймауты и давление">{p.timeouts}</Block>
          </div>
          <section>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '8px 0 10px' }}>
              <h2 style={{ flex: 1 }}>Игроки</h2>
              <button className="btn" onClick={() => setEdit({ type: 'opp' })}>Изменить состав</button>
            </div>
            {(opp.players || []).length === 0 ? <div className="empty">Состав не указан.</div> : (
              <div className="roster">
                {opp.players.map((pl) => (
                  <button key={pl.nick} className="card pl" onClick={() => goMoves({ player: pl.nick })} title="Показать страты с этим игроком">
                    <div className="pl-h"><b>{pl.nick}</b>{pl.role && <span className="tag">{pl.role}</span>}</div>
                    {pl.notes && <div className="muted small">{pl.notes}</div>}
                    <span className="small muted">{movesBy((x) => (x.players || []).includes(pl.nick))} страт →</span>
                  </button>
                ))}
              </div>
            )}
          </section>
          {opp.notes && <Block title="Заметки">{opp.notes}</Block>}
        </div>
      )}

      {tab === 'maps' && (
        <div className="ov">
          <div className="ov-act"><button className="btn pri" onClick={() => setEdit({ type: 'pool' })}>Пики / баны и вето</button></div>
          <div className="pool">
            {MAPS.map((m) => {
              const st = POOL_STATUS[statusOf(m.id)];
              const r = rec[m.id];
              const n = movesBy((x) => x.map === m.id);
              return (
                <button key={m.id} className={`poolc${pmap === m.id ? ' sel' : ''}`} style={{ '--img': `url(/maps/${m.id}.webp)`, '--sc': st.color }} onClick={() => setPmap(pmap === m.id ? null : m.id)} aria-pressed={pmap === m.id}>
                  <span className="pst">{st.label}</span>
                  <span className="pname">{m.name}</span>
                  <span className="pmeta">
                    {r ? <><b style={{ color: '#7fcf6a' }}>{r.w}W</b> <b style={{ color: '#ff8080' }}>{r.l}L</b> · {Math.round((r.w / (r.w + r.l)) * 100)}%</> : 'нет матчей'} · {n} страт
                  </span>
                  {p.map_pool?.[m.id]?.notes && <span className="pnote">{p.map_pool[m.id].notes}</span>}
                </button>
              );
            })}
          </div>
          {pmap && (() => {
            const m = mapById(pmap);
            const mp = p.map_pool?.[pmap] || {};
            const list = moves.filter((x) => x.map === pmap || x.map === 'any');
            const players = opp.players || [];
            return (
              <section className="card mdet">
                <div className="md-h" style={{ '--img': `url(/maps/${pmap}.webp)` }}>
                  <h2>{m.name}</h2>
                  <span className="pst2" style={{ background: POOL_STATUS[mp.status || 'unknown'].color }}>{POOL_STATUS[mp.status || 'unknown'].label}</span>
                  <span style={{ flex: 1 }} />
                  <button className="btn" onClick={() => setEdit({ type: 'pos', map: pmap })}>Позиции и статус</button>
                </div>
                {mp.notes && <p className="pre" style={{ padding: '0 16px' }}>{mp.notes}</p>}
                <div style={{ padding: '0 16px' }}>
                  <h3 style={{ margin: '6px 0 8px' }}>Позиции игроков</h3>
                  {players.length === 0 ? <div className="muted small">Добавь состав соперника.</div> : (
                    <table className="ptab">
                      <thead><tr><th>Игрок</th><th className="side-T">За T</th><th className="side-CT">За CT</th></tr></thead>
                      <tbody>
                        {players.map((pl) => (
                          <tr key={pl.nick}>
                            <td><b>{pl.nick}</b>{pl.role ? <span className="muted small"> · {pl.role}</span> : ''}</td>
                            <td>{mp.positions?.[pl.nick]?.t || <span className="muted">—</span>}</td>
                            <td>{mp.positions?.[pl.nick]?.ct || <span className="muted">—</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <div style={{ padding: '4px 16px 16px' }}>
                  <h3 style={{ margin: '10px 0 8px' }}>Их страты на {m.name}</h3>
                  <TwoSides list={list} onOpen={setView} onAdd={(sd) => setEdit({ type: 'move', item: null, defaults: { map: pmap, side: sd } })} />
                </div>
              </section>
            );
          })()}
          {!pmap && <p className="muted small">Нажми на карту — откроются позиции их игроков и их страты за T и CT.</p>}
          <Block title="Вето" empty="Как они обычно банят и пикают в BO1 / BO3.">{p.veto_notes}</Block>
          <p className="muted small">W/L считается автоматически по вкладке «Матчи».</p>
        </div>
      )}

      {tab === 'moves' && (
        <>
          <div className="bar">
            <div className="chips">
              <button className={`chip${map === 'all' ? ' on' : ''}`} onClick={() => setMap('all')}>Все карты</button>
              {MAPS.map((m) => (
                <button key={m.id} className={`chip${map === m.id ? ' on' : ''}`} onClick={() => setMap(m.id)}>{m.name}</button>
              ))}
            </div>
            <span style={{ flex: 1 }} />
            <button className="btn pri" onClick={() => setEdit({ type: 'move', item: null })}>+ Их страта</button>
          </div>
          {player !== 'all' && <p className="small">Страты с игроком <b>{player}</b> · <button className="btn ghost small" onClick={() => setPlayer('all')}>показать всех</button></p>}
          {order.length === 0 ? (
            <div className="empty">{moves.length ? 'Ничего по фильтрам.' : 'Страт соперника пока нет — запиши, что они делают за T и CT и как это дефать.'}</div>
          ) : order.map((k) => (
            <section key={k} style={{ marginBottom: 26 }}>
              <h2 style={{ marginBottom: 10 }}>{mapName(k)}</h2>
              <TwoSides list={groups[k]} onOpen={setView} onAdd={(sd) => setEdit({ type: 'move', item: null, defaults: { map: k, side: sd } })} />
            </section>
          ))}
        </>
      )}

      {tab === 'matches' && (
        <div className="ov">
          <div className="ov-act">
            <span className="muted" style={{ marginRight: 'auto' }}>{matches.length ? `${wins} побед · ${losses} поражений` : ''}</span>
            <button className="btn pri" onClick={() => setEdit({ type: 'match', index: null })}>+ Матч</button>
          </div>
          {matches.length === 0 ? (
            <div className="empty">Добавляй их последние матчи — карта, счёт, что заметили. Отсюда считается W/L по картам.</div>
          ) : (
            <div className="mlist">
              {matches.map((m, i) => (
                <button key={i} className="card mrow" onClick={() => setEdit({ type: 'match', index: i })}>
                  <span className="mres" style={{ background: RES[m.result]?.c || '#4a5566' }}>{RES[m.result]?.t || '?'}</span>
                  <div className="mmain">
                    <div><b>vs {m.vs || '?'}</b> · {mapName(m.map)} {m.score && <b className="mscore">{m.score}</b>}</div>
                    <div className="muted small">{fmtDate(m.date)}{m.event ? ` · ${m.event}` : ''}</div>
                    {m.notes && <div className="small">{m.notes}</div>}
                  </div>
                  {m.link && <a className="btn ghost small" href={m.link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Матч ↗</a>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {view && (
        <Modal title={view.title} onClose={() => setView(null)} footer={<>
          <span className="muted small" style={{ marginRight: 'auto', alignSelf: 'center' }}>{view.author ? `добавил ${view.author}` : ''}</span>
          <button className="btn danger" onClick={() => del(`/api/moves/${view.id}`, 'мув', done)}>Удалить</button>
          <button className="btn" onClick={() => setEdit({ type: 'move', item: view })}>Редактировать</button>
        </>}>
          <div className="ltags">
            <span className="tag">{mapName(view.map)}</span>
            <span className={`tag side-${view.side === 'CT' ? 'CT' : 'T'}`}>их {view.side === 'CT' ? 'CT' : 'T'}</span>
            <span className="tag">{MOVE_KINDS[view.kind] || view.kind}</span>
            {(view.players || []).map((n) => <span key={n} className="tag">{n}</span>)}
          </div>
          {view.when_text && <div><b>Когда:</b> {view.when_text}</div>}
          {view.what && <section><h3>{view.side === 'CT' ? 'Их расстановка' : 'Что делают'}</h3><p className="pre">{view.what}</p></section>}
          {view.counter && <section className="cbox"><h3>{view.side === 'CT' ? '⚔ Как ломать (мы за T)' : '🛡 Как дефать (мы за CT)'}</h3><p className="pre">{view.counter}</p></section>}
          {view.image && <Shot base={mediaBase} path={view.image} label="Скрин" />}
          <Video base={mediaBase} path={view.video} />
        </Modal>
      )}

      {edit?.type === 'opp' && <OpponentForm initial={opp} onClose={() => setEdit(null)} onSaved={done} />}
      {edit?.type === 'overview' && <EditOverview opp={opp} onClose={() => setEdit(null)} onSaved={done} />}
      {edit?.type === 'pool' && <EditPool opp={opp} onClose={() => setEdit(null)} onSaved={done} />}
      {edit?.type === 'pos' && <EditPositions opp={opp} mapId={edit.map} onClose={() => setEdit(null)} onSaved={done} />}
      {edit?.type === 'match' && <EditMatch opp={opp} index={edit.index} onClose={() => setEdit(null)} onSaved={done} />}
      {edit?.type === 'move' && (
        <MoveForm opp={opp} base={mediaBase} initial={edit.item}
          defaults={edit.defaults || { map: map === 'all' ? 'any' : map, side: 'T', players: player === 'all' ? [] : [player] }}
          onClose={() => setEdit(null)} onSaved={done} />
      )}

      <div style={{ marginTop: 40 }}>
        <button className="btn ghost danger" onClick={() => del(`/api/opponents/${opp.id}`, `соперника «${opp.name}» со всеми мувами`, () => router.push('/opponents'))}>
          Удалить соперника
        </button>
      </div>

      <style>{`
        .ohead{padding:20px;display:grid;gap:16px;margin-bottom:16px}
        .oh-top{display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap}
        .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
        .kpi{background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;display:grid;gap:4px;align-content:start}
        .form{display:flex;gap:4px}.form span{width:24px;height:24px;border-radius:5px;display:grid;place-items:center;font-weight:800;font-size:12px;color:#0d1015}
        .otabs{margin-bottom:16px;flex-wrap:wrap}
        .seg{display:inline-flex;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:4px;gap:4px}
        .seg button{appearance:none;border:0;background:transparent;color:var(--mute);font:600 15px var(--f-body);padding:8px 14px;border-radius:9px;cursor:pointer;min-height:40px}
        .seg button.on{background:var(--ink);color:var(--bg)}
        .ov{display:grid;gap:12px}
        .ov-act{display:flex;justify-content:flex-end;align-items:center;gap:10px}
        .ob{padding:14px 16px;display:grid;gap:6px;align-content:start}
        .ob h3{font-size:18px}
        .ob-acc{border-left:4px solid var(--t)}
        .roster{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
        .pl{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:12px 14px;display:grid;gap:6px;align-content:start;border-top:3px solid var(--tc)}
        .pl:hover{border-color:var(--t)}.pl-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pl-h b{font-size:17px}
        .pool{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
        .poolc{appearance:none;text-align:left;font:inherit;color:#fff;cursor:pointer;border:1px solid var(--line);border-radius:12px;min-height:150px;padding:12px;
          display:flex;flex-direction:column;justify-content:flex-end;gap:3px;position:relative;overflow:hidden;
          background:linear-gradient(180deg,rgba(10,12,16,.15) 0%,rgba(10,12,16,.92) 75%),var(--img) center/cover;border-bottom:4px solid var(--sc)}
        .poolc:hover{border-color:var(--sc)}
        .pst{position:absolute;top:10px;left:10px;background:var(--sc);color:#0d1015;font-weight:800;font-size:12px;padding:3px 8px;border-radius:6px}
        .pname{font:700 26px var(--f-head);text-shadow:0 2px 8px rgba(0,0,0,.7)}
        .pmeta{font-size:13px;color:#d4dae3}.pnote{font-size:13px;color:#e8ecf1}
        .poolc.sel{outline:3px solid var(--sc);outline-offset:2px}
        .mdet{overflow:hidden;display:grid;gap:8px}
        .md-h{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:18px 16px;background:linear-gradient(90deg,rgba(13,16,21,.95),rgba(13,16,21,.4)),var(--img) center/cover}
        .md-h h2{font-size:32px}
        .pst2{color:#0d1015;font-weight:800;font-size:13px;padding:4px 10px;border-radius:6px}
        .ptab{width:100%;border-collapse:collapse}
        .ptab th{text-align:left;font-size:13px;padding:6px 8px;border-bottom:1px solid var(--line)}
        .ptab td{padding:8px;border-bottom:1px solid var(--line);vertical-align:top}
        .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
        .col{display:grid;gap:10px;align-content:start}
        .col-h{font:700 17px var(--f-head);display:flex;align-items:center;gap:8px;justify-content:space-between}
        .mc-T{border-top:3px solid var(--t)}.mc-CT{border-top:3px solid var(--ct)}
        .clamp2{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line}
        .cnt-T{border-left-color:var(--ct)}.cnt-CT{border-left-color:var(--t)}
        @media(max-width:760px){.two{grid-template-columns:minmax(0,1fr)}}
        .bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px}
        .fch[style]{display:inline-flex;align-items:center;gap:6px}.fch[style].on{background:var(--cc);border-color:var(--cc);color:#0d1015}
        .mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
        .mcard{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:16px;display:grid;gap:8px;align-content:start}
        .mcard:hover{border-color:var(--t)}
        .ltags{display:flex;flex-wrap:wrap;gap:6px}
        .cnt{border-left:3px solid var(--ct);padding-left:8px;white-space:pre-line}
        .cbox{border-left:3px solid var(--ct);padding-left:12px}
        .pre{white-space:pre-wrap;margin:0}
        .mlist{display:grid;gap:8px}
        .mrow{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:12px;display:flex;gap:12px;align-items:center}
        .mrow:hover{border-color:var(--t)}
        .mres{width:34px;height:34px;flex:none;border-radius:8px;display:grid;place-items:center;font-weight:800;color:#0d1015}
        .mmain{flex:1;display:grid;gap:2px}.mscore{font-variant-numeric:tabular-nums;margin-left:4px}
        .btn.small{min-height:30px;font-size:13px;padding:0 10px}
      `}</style>
    </main>
  );
}
