'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from './Modal';
import OpponentForm from './OpponentForm';
import MoveForm from './MoveForm';
import { EditPlan, EditPool, EditPositions } from './OppEditors';
import { Shot, Video } from './Media';
import FaceitTab from './FaceitTab';
import { MAPS, POOL_STATUS, OPP_ROUNDS, mapById } from '@/lib/constants';

const mapName = (id) => (id === 'any' ? 'Любая карта' : mapById(id)?.name || id);
const ECO_ORDER = Object.keys(OPP_ROUNDS);

function EcoTag({ eco }) {
  const e = OPP_ROUNDS[eco] || OPP_ROUNDS.custom;
  if (eco === 'custom' || !OPP_ROUNDS[eco]) return null;
  return <span className="tag rtag" style={{ '--rc': e.color }}><span className="dot" style={{ background: e.color }} />{e.label}</span>;
}

function MoveCard({ x, onOpen }) {
  const ct = x.side === 'CT';
  return (
    <button className={`card mcard mc-${ct ? 'CT' : 'T'}`} onClick={() => onOpen(x)}>
      <div className="ltags">
        <EcoTag eco={x.economy} />
        {x.map === 'any' && <span className="tag">любая карта</span>}
        {(x.video || x.image) && <span className="tag">вложение</span>}
      </div>
      <h3>{x.title}</h3>
      {x.what && <div className="small clamp2">{x.what}</div>}
      <div className={`small ans ans-${ct ? 'CT' : 'T'}`}>
        <b>{ct ? 'Как ломать:' : 'Как дефать:'}</b> {x.counter || <span className="muted">ещё не придумали</span>}
      </div>
    </button>
  );
}

function TwoSides({ list, onOpen, onAdd }) {
  const sort = (a, b) => ECO_ORDER.indexOf(a.economy || 'buy') - ECO_ORDER.indexOf(b.economy || 'buy');
  const T = list.filter((x) => x.side !== 'CT').sort(sort);
  const C = list.filter((x) => x.side === 'CT').sort(sort);
  return (
    <div className="two">
      <div className="col">
        <div className="col-h"><span className="side-T">Они за T</span> <span className="muted small">→ мы дефаем</span>
          <button className="btn ghost small" onClick={() => onAdd('T')}>+ раунд</button></div>
        {T.length ? T.map((x) => <MoveCard key={x.id} x={x} onOpen={onOpen} />) : <div className="muted small">пока нет</div>}
      </div>
      <div className="col">
        <div className="col-h"><span className="side-CT">Они за CT</span> <span className="muted small">→ мы ломаем</span>
          <button className="btn ghost small" onClick={() => onAdd('CT')}>+ раунд</button></div>
        {C.length ? C.map((x) => <MoveCard key={x.id} x={x} onOpen={onOpen} />) : <div className="muted small">пока нет</div>}
      </div>
    </div>
  );
}

function MapChips({ ids, empty }) {
  if (!ids.length) return <span className="muted small">{empty}</span>;
  return <div className="ltags">{ids.map((id) => <span key={id} className="mchip" style={{ '--img': `url(/maps/${id}.webp)` }}>{mapById(id)?.name}</span>)}</div>;
}

export default function OpponentView({ opp, moves, error, mediaBase }) {
  const router = useRouter();
  const p = opp.profile || {};
  const [tab, setTab] = useState('overview');
  const [pmap, setPmap] = useState(null);
  const [fmap, setFmap] = useState('all');
  const [feco, setFeco] = useState('all');
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState(null);

  useEffect(() => { try { const t = sessionStorage.getItem(`otab:${opp.id}`); if (t && ['overview', 'maps', 'moves', 'faceit'].includes(t)) setTab(t); } catch {} }, [opp.id]);
  const pickTab = (t) => { setTab(t); try { sessionStorage.setItem(`otab:${opp.id}`, t); } catch {} };

  const statusOf = (id) => p.map_pool?.[id]?.status || 'unknown';
  const byStatus = (...st) => MAPS.filter((m) => st.includes(statusOf(m.id))).map((m) => m.id);
  const theirBans = byStatus('permaban', 'ban');
  const theirPicks = byStatus('comfort', 'pick');
  const count = (id) => moves.filter((x) => x.map === id).length;

  const shownMoves = moves.filter((x) => (fmap === 'all' || x.map === fmap || x.map === 'any') && (feco === 'all' || (OPP_ROUNDS[x.economy] ? x.economy : 'custom') === feco));
  const groups = {};
  shownMoves.forEach((x) => { (groups[x.map] ||= []).push(x); });
  const order = ['any', ...MAPS.map((m) => m.id)].filter((k) => groups[k]);

  function done() { setEdit(null); setView(null); router.refresh(); }
  async function del(url, what, after) {
    if (!window.confirm(`Удалить ${what}? Это нельзя отменить.`)) return;
    const r = await fetch(url, { method: 'DELETE' });
    if (r.ok) after();
  }
  const addMove = (map, side) => setEdit({ type: 'move', item: null, defaults: { map: map || 'any', side: side || 'T' } });

  return (
    <main className="wrap" style={{ padding: '24px 0 70px' }}>
      <section className="ohead">
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1>{opp.name} {opp.tag && <span className="muted" style={{ fontSize: '.55em' }}>[{opp.tag}]</span>}</h1>
          <div className="roster-line">
            {(opp.players || []).length
              ? opp.players.map((pl) => <span key={pl.nick} className="rl"><b>{pl.nick}</b>{pl.role && <span className="tag">{pl.role}</span>}</span>)
              : <span className="muted small">состав не указан</span>}
          </div>
        </div>
        {opp.link && <a className="btn ghost" href={opp.link} target="_blank" rel="noreferrer">Профиль ↗</a>}
        <button className="btn" onClick={() => setEdit({ type: 'opp' })}>Состав и роли</button>
      </section>

      <div className="seg otabs" role="tablist">
        {[['overview', 'Обзор'], ['maps', 'Карты и позиции'], ['moves', `Их раунды и мувы ${moves.length}`], ['faceit', 'FACEIT + ИИ']].map(([k, t]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => pickTab(k)}>{t}</button>
        ))}
      </div>
      {error && <p className="err">Ошибка базы: {error}</p>}

      {tab === 'overview' && (
        <div className="ov">
          <div className="grid2">
            <section className="card ob">
              <div className="ob-h"><h3>Их пики и баны</h3><button className="btn ghost small" onClick={() => setEdit({ type: 'pool' })}>Изменить</button></div>
              <div className="pb-row"><span className="lbl" style={{ color: '#ff8080' }}>Банят</span><MapChips ids={theirBans} empty="не знаем" /></div>
              <div className="pb-row"><span className="lbl" style={{ color: '#7fcf6a' }}>Пикают</span><MapChips ids={theirPicks} empty="не знаем" /></div>
              {p.veto_notes && <div className="pre small">{p.veto_notes}</div>}
            </section>
            <section className="card ob ob-acc">
              <div className="ob-h"><h3>Наш план</h3><button className="btn ghost small" onClick={() => setEdit({ type: 'plan' })}>Изменить</button></div>
              <div className="pb-row"><span className="lbl">Баним</span><MapChips ids={p.our_bans || []} empty="—" /></div>
              <div className="pb-row"><span className="lbl">Пикаем</span><MapChips ids={p.our_picks || []} empty="—" /></div>
              {p.gameplan ? <div className="pre">{p.gameplan}</div> : <div className="muted small">Что банить, что пикать, как играть против них.</div>}
            </section>
          </div>
          <section className="card ob">
            <div className="ob-h"><h3>Заметки по их игре</h3><button className="btn ghost small" onClick={() => setEdit({ type: 'plan' })}>Изменить</button></div>
            {opp.notes ? <div className="pre">{opp.notes}</div> : <div className="muted small">Пишите сюда всё, что заметили.</div>}
          </section>
          <section>
            <h2 style={{ margin: '10px 0' }}>Карты</h2>
            <div className="pool sm">
              {MAPS.map((m) => {
                const st = POOL_STATUS[statusOf(m.id)];
                return (
                  <button key={m.id} className="poolc" style={{ '--img': `url(/maps/${m.id}.webp)`, '--sc': st.color }} onClick={() => { setPmap(m.id); pickTab('maps'); }}>
                    <span className="pst">{st.label}</span>
                    <span className="pname">{m.name}</span>
                    <span className="pmeta">{count(m.id)} мувов</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {tab === 'maps' && (
        <div className="ov">
          <div className="pool">
            {MAPS.map((m) => {
              const st = POOL_STATUS[statusOf(m.id)];
              return (
                <button key={m.id} className={`poolc${pmap === m.id ? ' sel' : ''}`} style={{ '--img': `url(/maps/${m.id}.webp)`, '--sc': st.color }} onClick={() => setPmap(pmap === m.id ? null : m.id)} aria-pressed={pmap === m.id}>
                  <span className="pst">{st.label}</span>
                  <span className="pname">{m.name}</span>
                  <span className="pmeta">{count(m.id)} мувов</span>
                </button>
              );
            })}
          </div>
          {!pmap && <p className="muted">Выбери карту — там их позиции и мувы за T и CT.</p>}
          {pmap && (() => {
            const m = mapById(pmap);
            const mp = p.map_pool?.[pmap] || {};
            const players = opp.players || [];
            return (
              <section className="card mdet">
                <div className="md-h" style={{ '--img': `url(/maps/${pmap}.webp)` }}>
                  <h2>{m.name}</h2>
                  <span className="pst2" style={{ background: POOL_STATUS[statusOf(pmap)].color }}>{POOL_STATUS[statusOf(pmap)].label}</span>
                  <span style={{ flex: 1 }} />
                  <button className="btn" onClick={() => setEdit({ type: 'pos', map: pmap })}>Позиции</button>
                </div>
                <div className="md-b">
                  {players.length === 0 ? <div className="muted small">Добавь состав соперника.</div> : (
                    <table className="ptab">
                      <thead><tr><th>Игрок</th><th className="side-CT">За CT</th><th className="side-T">За T</th></tr></thead>
                      <tbody>
                        {players.map((pl) => (
                          <tr key={pl.nick}>
                            <td><b>{pl.nick}</b>{pl.role ? <span className="muted small"> · {pl.role}</span> : ''}</td>
                            <td>{mp.positions?.[pl.nick]?.ct || <span className="muted">—</span>}</td>
                            <td>{mp.positions?.[pl.nick]?.t || <span className="muted">—</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {mp.notes && <p className="pre small">{mp.notes}</p>}
                  <h3 style={{ margin: '8px 0 0' }}>Их мувы на {m.name}</h3>
                  <TwoSides list={moves.filter((x) => x.map === pmap || x.map === 'any')} onOpen={setView} onAdd={(sd) => addMove(pmap, sd)} />
                </div>
              </section>
            );
          })()}
        </div>
      )}

      {tab === 'moves' && (
        <>
          <div className="bar">
            <div className="chips">
              <button className={`chip${fmap === 'all' ? ' on' : ''}`} onClick={() => setFmap('all')}>Все карты</button>
              {MAPS.map((m) => <button key={m.id} className={`chip${fmap === m.id ? ' on' : ''}`} onClick={() => setFmap(m.id)}>{m.name}</button>)}
            </div>
            <div className="chips">
              <button className={`chip${feco === 'all' ? ' on' : ''}`} onClick={() => setFeco('all')}>Любой раунд</button>
              {Object.entries(OPP_ROUNDS).map(([k, v]) => (
                <button key={k} className={`chip fch${feco === k ? ' on' : ''}`} style={{ '--cc': v.color }} onClick={() => setFeco(feco === k ? 'all' : k)}>{v.label}</button>
              ))}
            </div>
            <span style={{ flex: 1 }} />
            <button className="btn pri" onClick={() => addMove(fmap === 'all' ? 'any' : fmap, 'T')}>+ Раунд / мув</button>
          </div>
          {order.length === 0 ? (
            <div className="empty">{moves.length ? 'Ничего по фильтрам.' : 'Выбери раунд (пистолетка, бай на бай, форс, эко) или назови свой — и запиши заметку и наш ответ.'}</div>
          ) : order.map((k) => (
            <section key={k} style={{ marginBottom: 26 }}>
              <h2 style={{ marginBottom: 10 }}>{mapName(k)}</h2>
              <TwoSides list={groups[k]} onOpen={setView} onAdd={(sd) => addMove(k, sd)} />
            </section>
          ))}
        </>
      )}

      {tab === 'faceit' && <FaceitTab opp={opp} />}

      {view && (
        <Modal title={view.title} onClose={() => setView(null)} footer={<>
          <span className="muted small" style={{ marginRight: 'auto', alignSelf: 'center' }}>{view.author ? `добавил ${view.author}` : ''}</span>
          <button className="btn danger" onClick={() => del(`/api/moves/${view.id}`, 'мув', done)}>Удалить</button>
          <button className="btn" onClick={() => setEdit({ type: 'move', item: view })}>Редактировать</button>
        </>}>
          <div className="ltags">
            <span className="tag">{mapName(view.map)}</span>
            <span className={`tag side-${view.side === 'CT' ? 'CT' : 'T'}`}>они за {view.side === 'CT' ? 'CT' : 'T'}</span>
            <EcoTag eco={view.economy} />
          </div>
          {view.what && <section><h3>Заметка</h3><p className="pre">{view.what}</p></section>}
          <section className={`ansbox ans-${view.side === 'CT' ? 'CT' : 'T'}`}>
            <h3>{view.side === 'CT' ? 'Наш ответ: как ломать (мы за T)' : 'Наш ответ: как дефать (мы за CT)'}</h3>
            {view.counter ? <p className="pre">{view.counter}</p> : <p className="muted">Ещё не придумали — нажми «Редактировать».</p>}
          </section>
          {view.image && <Shot base={mediaBase} path={view.image} label="Скрин" />}
          <Video base={mediaBase} path={view.video} />
        </Modal>
      )}

      {edit?.type === 'opp' && <OpponentForm initial={opp} onClose={() => setEdit(null)} onSaved={done} />}
      {edit?.type === 'plan' && <EditPlan opp={opp} onClose={() => setEdit(null)} onSaved={done} />}
      {edit?.type === 'pool' && <EditPool opp={opp} onClose={() => setEdit(null)} onSaved={done} />}
      {edit?.type === 'pos' && <EditPositions opp={opp} mapId={edit.map} onClose={() => setEdit(null)} onSaved={done} />}
      {edit?.type === 'move' && (
        <MoveForm opp={opp} base={mediaBase} initial={edit.item} defaults={edit.defaults}
          onClose={() => setEdit(null)} onSaved={done} />
      )}

      <div style={{ marginTop: 40 }}>
        <button className="btn ghost danger" onClick={() => del(`/api/opponents/${opp.id}`, `соперника «${opp.name}» со всеми мувами`, () => router.push('/opponents'))}>
          Удалить соперника
        </button>
      </div>

      <style>{`
        .ohead{display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap;margin-bottom:16px}
        .roster-line{display:flex;flex-wrap:wrap;gap:8px 14px;margin-top:10px}
        .rl{display:inline-flex;gap:6px;align-items:center}.rl b{font-size:16px}
        .otabs{margin-bottom:16px;flex-wrap:wrap}
        .seg{display:inline-flex;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:4px;gap:4px}
        .seg button{appearance:none;border:0;background:transparent;color:var(--mute);font:600 15px var(--f-body);padding:8px 14px;border-radius:9px;cursor:pointer;min-height:40px}
        .seg button.on{background:var(--ink);color:var(--bg)}
        .ov{display:grid;gap:12px}
        .ob{padding:14px 16px;display:grid;gap:10px;align-content:start}
        .ob-h{display:flex;align-items:center;gap:8px}.ob-h h3{flex:1;font-size:19px}
        .ob-acc{border-left:4px solid var(--t)}
        .pb-row{display:grid;grid-template-columns:70px minmax(0,1fr);gap:8px;align-items:center}
        .lbl{font-weight:700;font-size:13px}
        .mchip{font-weight:700;font-size:13px;color:#fff;padding:5px 10px;border-radius:6px;background:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)),var(--img) center/cover}
        .pool{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
        .pool.sm .poolc{min-height:110px}
        .poolc{appearance:none;text-align:left;font:inherit;color:#fff;cursor:pointer;border:1px solid var(--line);border-radius:12px;min-height:130px;padding:12px;
          display:flex;flex-direction:column;justify-content:flex-end;gap:3px;position:relative;overflow:hidden;
          background:linear-gradient(180deg,rgba(10,12,16,.15) 0%,rgba(10,12,16,.9) 75%),var(--img) center/cover;border-bottom:4px solid var(--sc)}
        .poolc:hover{border-color:var(--sc)}.poolc.sel{outline:3px solid var(--sc);outline-offset:2px}
        .pst{position:absolute;top:10px;left:10px;background:var(--sc);color:#0d1015;font-weight:800;font-size:12px;padding:3px 8px;border-radius:6px}
        .pname{font:700 24px var(--f-head);text-shadow:0 2px 8px rgba(0,0,0,.7)}
        .pmeta{font-size:13px;color:#d4dae3}
        .mdet{overflow:hidden}
        .md-h{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:18px 16px;background:linear-gradient(90deg,rgba(13,16,21,.95),rgba(13,16,21,.4)),var(--img) center/cover}
        .md-h h2{font-size:32px}
        .md-b{padding:14px 16px 18px;display:grid;gap:12px}
        .pst2{color:#0d1015;font-weight:800;font-size:13px;padding:4px 10px;border-radius:6px}
        .ptab{width:100%;border-collapse:collapse}
        .ptab th{text-align:left;font-size:13px;padding:6px 8px;border-bottom:1px solid var(--line)}
        .ptab td{padding:9px 8px;border-bottom:1px solid var(--line);vertical-align:top;font-weight:600}
        .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
        .col{display:grid;gap:10px;align-content:start}
        .col-h{font:700 18px var(--f-head);display:flex;align-items:center;gap:8px}.col-h .btn{margin-left:auto}
        .mcard{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:14px;display:grid;gap:8px;align-content:start}
        .mcard:hover{border-color:var(--t)}
        .mc-T{border-top:3px solid var(--t)}.mc-CT{border-top:3px solid var(--ct)}
        .clamp2{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line}
        .ans{border-left:3px solid;padding:6px 8px;border-radius:0 6px 6px 0;background:var(--panel2);white-space:pre-line}
        .ans-T{border-color:var(--ct)}.ans-CT{border-color:var(--t)}
        .ansbox{border-left:4px solid;padding:10px 12px;border-radius:0 10px 10px 0;background:var(--panel2)}
        .ltags{display:flex;flex-wrap:wrap;gap:6px}
        .rtag{color:var(--rc);background:color-mix(in srgb,var(--rc) 15%,transparent)}
        .bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px}
        .fch[style].on{background:var(--cc);border-color:var(--cc);color:#0d1015}
        .fch[style]:not(.on){border-color:color-mix(in srgb,var(--cc) 40%,var(--line))}
        .pre{white-space:pre-wrap;margin:0}
        .btn.small{min-height:30px;font-size:13px;padding:0 10px}
        @media(max-width:760px){.two{grid-template-columns:minmax(0,1fr)}}
      `}</style>
    </main>
  );
}
