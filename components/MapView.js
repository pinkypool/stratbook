'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Modal from './Modal';
import LineupForm from './LineupForm';
import StratForm from './StratForm';
import { Shot, Video, VideoLink } from './Media';
import { TimelineView, Nick } from './Timeline';
import RadarView from './RadarView';
import RadarEditor from './RadarEditor';
import { NADES, SIDES, STRAT_KINDS, ECONOMY, ROSTER, sortTimeline, whoList } from '@/lib/constants';

const sortTimelineIds = (st) => sortTimeline(st.timeline).map((x) => x.lineup_id).filter(Boolean);
import { mediaUrl } from '@/lib/upload';

function NadeTag({ nade }) {
  const n = NADES[nade] || { label: nade, color: '#999' };
  return <span className="tag"><span className="dot" style={{ background: n.color }} />{n.label}</span>;
}
function EcoTag({ eco }) {
  const e = ECONOMY[eco || 'buy'];
  return e ? <span className="tag"><span className="dot" style={{ background: e.color }} />{e.label}</span> : null;
}
function SideTag({ side }) {
  return <span className={`tag side-${side}`}>{SIDES[side] || side}</span>;
}
const SIDE_C = { T: '#ff8a1f', CT: '#5ea8f0' };

export default function MapView({ map, lineups, strats, error, mediaBase }) {
  const router = useRouter();
  const [tab, setTab] = useState('strats');
  const [side, setSide] = useState('all');
  const [nade, setNade] = useState('all');
  const [eco, setEco] = useState('all');
  const [q, setQ] = useState('');
  // стек открытых окон: страта → граната → … «Назад» снимает верхнее
  const [stack, setStack] = useState([]); // [{type:'lineup'|'strat', id}]
  const [edit, setEdit] = useState(null);
  const [radar, setRadar] = useState(false);
  const [draw, setDraw] = useState(null); // {strat, value} — рисуем схему прямо из просмотра
  const [drawBusy, setDrawBusy] = useState(false);
  const [openN, setOpenN] = useState([]); // раскрытые гранаты в страте
  const toggleN = (id) => setOpenN((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  // запоминаем вкладку для карты
  useEffect(() => {
    try { const t = sessionStorage.getItem(`tab:${map.id}`); if (t) setTab(t); } catch {}
  }, [map.id]);
  const pickTab = (t) => { setTab(t); try { sessionStorage.setItem(`tab:${map.id}`, t); } catch {} };

  const byId = useMemo(() => Object.fromEntries(lineups.map((l) => [l.id, l])), [lineups]);
  const stratById = useMemo(() => Object.fromEntries(strats.map((s) => [s.id, s])), [strats]);
  const nicks = useMemo(() => {
    const set = new Set();
    strats.forEach((s) => (s.timeline || []).forEach((x) => whoList(x).forEach((w) => set.add(w))));
    lineups.forEach((l) => l.author && set.add(l.author));
    set.delete('player'); set.delete('гость');
    return [...set].sort();
  }, [strats, lineups]);

  const ql = q.trim().toLowerCase();
  const match = (...xs) => !ql || xs.some((x) => (Array.isArray(x) ? x.join(' ') : x || '').toLowerCase().includes(ql));
  const shownL = lineups.filter((l) =>
    (side === 'all' || l.side === side || l.side === 'ANY') &&
    (nade === 'all' || l.nade === nade) &&
    match(l.title, l.pos_note, l.aim_note, l.result_note, l.description, l.tags, l.throw_type));
  const shownS = strats.filter((s) => (side === 'all' || s.side === side) && (eco === 'all' || (s.economy || 'buy') === eco) &&
    match(s.name, s.plan, s.roles, (s.timeline || []).map((x) => `${whoList(x).join(' ')} ${x.action || ''}`)));
  const filtered = side !== 'all' || nade !== 'all' || eco !== 'all' || ql;
  const reset = () => { setSide('all'); setNade('all'); setEco('all'); setQ(''); };

  const top = stack[stack.length - 1] || null;
  useEffect(() => { setOpenN([]); }, [top?.id]);

  // Ссылка на страту/гранату: #s-<id> / #l-<id>
  useEffect(() => {
    const m = /^#(s|l)-([0-9a-f-]{36})$/i.exec(window.location.hash);
    if (!m) return;
    const type = m[1] === 's' ? 'strat' : 'lineup';
    const ok = type === 'strat' ? strats.some((x) => x.id === m[2]) : lineups.some((x) => x.id === m[2]);
    if (ok) { setStack([{ type, id: m[2] }]); if (type === 'strat') pickTab('strats'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const url = top ? `#${top.type === 'strat' ? 's' : 'l'}-${top.id}` : window.location.pathname + window.location.search;
    if (window.location.hash !== (top ? url : '')) window.history.replaceState(window.history.state, '', url);
  }, [top?.type, top?.id]);
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {}
  }
  const linkBtn = <button className="btn ghost small" onClick={copyLink}>{copied ? 'Скопировано' : 'Скопировать ссылку'}</button>;
  const below = stack[stack.length - 2] || null;
  const current = top ? (top.type === 'lineup' ? byId[top.id] : stratById[top.id]) : null;
  const open = (type, id) => setStack((s) => [...s, { type, id }]);
  const back = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const closeAll = useCallback(() => setStack([]), []);
  const swapTop = (id) => setStack((s) => [...s.slice(0, -1), { type: 'lineup', id }]);

  // листать гранаты ← → внутри открытой раскидки (по текущим фильтрам)
  const navList = shownL.some((l) => l.id === top?.id) ? shownL : lineups;
  const idx = top?.type === 'lineup' ? navList.findIndex((l) => l.id === top.id) : -1;
  const prevL = idx > 0 ? navList[idx - 1] : null;
  const nextL = idx >= 0 && idx < navList.length - 1 ? navList[idx + 1] : null;
  useEffect(() => {
    if (top?.type !== 'lineup' || edit) return;
    const k = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)) return;
      if (e.key === 'ArrowLeft' && prevL) swapTop(prevL.id);
      if (e.key === 'ArrowRight' && nextL) swapTop(nextL.id);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const backLabel = below ? (below.type === 'strat' ? `к страте` : 'к гранате') : undefined;
  // гранаты страты: сначала по порядку таймингов, потом остальные отмеченные
  const stratNades = (st) => {
    const ids = [...sortTimelineIds(st), ...(st.lineup_ids || [])];
    return [...new Set(ids)].map((id) => byId[id]).filter(Boolean);
  };
  const whoThrows = (st, lid) => [...new Set((st.timeline || []).filter((x) => x.lineup_id === lid).flatMap(whoList))];
  const usedIn = (lid) => strats.filter((s) => (s.lineup_ids || []).includes(lid) || (s.timeline || []).some((x) => x.lineup_id === lid));

  async function remove(type, item) {
    const what = type === 'lineup' ? `раскидку «${item.title}»` : `страту «${item.name}»`;
    if (!window.confirm(`Удалить ${what}? Это нельзя отменить.`)) return;
    const r = await fetch(`/api/${type === 'lineup' ? 'lineups' : 'strats'}/${item.id}`, { method: 'DELETE' });
    if (r.ok) { back(); router.refresh(); }
  }
  function saved(row) {
    const wasNew = !edit?.item;
    setEdit(null);
    router.refresh();
    if (wasNew && row?.id) setStack([{ type: edit.type, id: row.id }]);
  }

  return (
    <>
      <section className="hero" style={{ '--img': `url(/maps/${map.id}.webp)` }}>
        <div className="wrap hero-in">
          <img className="hero-ic" src={`/maps/${map.id}-icon.png`} alt="" />
          <div style={{ flex: 1 }}>
            <h1>{map.name}</h1>
            <div className="hero-st">{lineups.length} раскидок · {strats.length} страт</div>
          </div>
          <button className="btn" onClick={() => setRadar(true)}>Радар</button>
          <Link className="btn" href={`/map/${map.id}/print`}>Печать / PDF</Link>
        </div>
      </section>

      <main className="wrap" style={{ padding: '18px 0 70px' }}>
        <div className="bar">
          <div className="seg" role="tablist">
            <button role="tab" aria-selected={tab === 'strats'} className={tab === 'strats' ? 'on' : ''} onClick={() => pickTab('strats')}>Стратки <b>{strats.length}</b></button>
            <button role="tab" aria-selected={tab === 'lineups'} className={tab === 'lineups' ? 'on' : ''} onClick={() => pickTab('lineups')}>Все гранаты <b>{lineups.length}</b></button>
          </div>
          <span style={{ flex: 1 }} />
          <button className="btn pri" onClick={() => setEdit({ type: tab === 'lineups' ? 'lineup' : 'strat', item: null })}>
            + {tab === 'lineups' ? 'Раскидка' : 'Страта'}
          </button>
        </div>

        <div className="filters">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск: окно, A-сайт, ник, тег…" style={{ maxWidth: 300 }} />
          <div className="chips">
            {['all', 'T', 'CT'].map((s) => (
              <button key={s} className={`chip fch${side === s ? ' on' : ''}`} style={s === 'all' ? undefined : { '--cc': SIDE_C[s] }} onClick={() => setSide(s)}>
                {s === 'all' ? 'T + CT' : s}
              </button>
            ))}
          </div>
          {tab === 'lineups' && (
            <div className="chips">
              <button className={`chip${nade === 'all' ? ' on' : ''}`} onClick={() => setNade('all')}>Все</button>
              {Object.entries(NADES).map(([k, v]) => (
                <button key={k} className={`chip fch${nade === k ? ' on' : ''}`} style={{ '--cc': v.color }} onClick={() => setNade(nade === k ? 'all' : k)}>
                  <span className="fdot" />{v.label}
                </button>
              ))}
            </div>
          )}
          {tab === 'strats' && (
            <div className="chips">
              <button className={`chip${eco === 'all' ? ' on' : ''}`} onClick={() => setEco('all')}>Любой раунд</button>
              {Object.entries(ECONOMY).map(([k, v]) => (
                <button key={k} className={`chip fch${eco === k ? ' on' : ''}`} style={{ '--cc': v.color }} onClick={() => setEco(eco === k ? 'all' : k)}>
                  <span className="fdot" />{v.label}
                </button>
              ))}
            </div>
          )}
          {filtered && <button className="btn ghost" onClick={reset}>Сбросить</button>}
        </div>

        {error && <p className="err">Ошибка базы: {error}</p>}

        {tab === 'lineups' && (shownL.length === 0 ? (
          <div className="empty">
            {lineups.length ? <>Ничего не нашлось. <button className="btn ghost" onClick={reset}>Сбросить фильтры</button></>
              : <>Раскидок пока нет. <button className="btn pri" onClick={() => setEdit({ type: 'lineup', item: null })}>+ Первая раскидка</button></>}
          </div>
        ) : (
          <div className="lgrid">
            {shownL.map((l) => {
              const thumb = mediaUrl(mediaBase, l.aim_img || l.result_img || l.pos_img);
              return (
                <button key={l.id} className="card lcard" style={{ '--nc': NADES[l.nade]?.color }} onClick={() => setStack([{ type: 'lineup', id: l.id }])}>
                  {thumb ? <img src={thumb} alt="" loading="lazy" /> : <div className="noimg">нет скрина</div>}
                  <div className="lbody">
                    <div className="ltags"><NadeTag nade={l.nade} /><SideTag side={l.side} />{l.video && <span className="tag">видео</span>}</div>
                    <h3>{l.title}</h3>
                    {l.throw_type && <div className="muted small">{l.throw_type}</div>}
                  </div>
                </button>
              );
            })}
          </div>
        ))}

        {tab === 'strats' && (shownS.length === 0 ? (
          <div className="empty">
            {strats.length ? <>Ничего не нашлось. <button className="btn ghost" onClick={reset}>Сбросить фильтры</button></>
              : <>Страт пока нет. <button className="btn pri" onClick={() => setEdit({ type: 'strat', item: null })}>+ Первая страта</button></>}
          </div>
        ) : (
          <div className="sgrid">
            {shownS.map((s) => (
              <button key={s.id} className="card scard" style={{ '--nc': SIDE_C[s.side] }} onClick={() => setStack([{ type: 'strat', id: s.id }])}>
                <div className="ltags"><SideTag side={s.side} /><EcoTag eco={s.economy} /><span className="tag">{STRAT_KINDS[s.kind] || s.kind}</span>
                  {s.lineup_ids?.length > 0 && <span className="tag">{s.lineup_ids.length} гранат</span>}
                  {Object.keys(s.radar?.players || {}).length > 0 && <span className="tag">схема</span>}</div>
                <h3>{s.name}</h3>
                {(s.timeline || []).length > 0 && (
                  <div className="ltags">{[...new Set(s.timeline.flatMap(whoList))].map((w) => <Nick key={w} who={w} />)}</div>
                )}
                {s.plan && <p className="muted small clamp">{s.plan}</p>}
              </button>
            ))}
          </div>
        ))}
      </main>

      {top?.type === 'lineup' && current && (
        <Modal
          title={current.title}
          onClose={closeAll}
          onBack={below ? back : undefined}
          backLabel={backLabel}
          headExtra={<>{linkBtn}{navList.length > 1 && (
            <div className="pn">
              <button className="btn ghost" disabled={!prevL} onClick={() => swapTop(prevL.id)} aria-label="Предыдущая граната" title="←">‹</button>
              <span className="muted small">{idx + 1}/{navList.length}</span>
              <button className="btn ghost" disabled={!nextL} onClick={() => swapTop(nextL.id)} aria-label="Следующая граната" title="→">›</button>
            </div>
          )}</>}
          footer={<>
            <span className="muted small" style={{ marginRight: 'auto', alignSelf: 'center' }}>{current.author ? `добавил ${current.author}` : ''}</span>
            <button className="btn danger" onClick={() => remove('lineup', current)}>Удалить</button>
            <button className="btn" onClick={() => setEdit({ type: 'lineup', item: current })}>Редактировать</button>
          </>}
        >
          <div className="ltags"><NadeTag nade={current.nade} /><SideTag side={current.side} />
            {current.throw_type && <span className="tag">{current.throw_type}</span>}
            {(current.tags || []).map((t) => <span key={t} className="tag">#{t}</span>)}</div>
          <div className="grid3">
            <Shot base={mediaBase} path={current.pos_img} label="1. Где встать" note={current.pos_note} />
            <Shot base={mediaBase} path={current.aim_img} label="2. Куда целиться" note={current.aim_note} />
            <Shot base={mediaBase} path={current.result_img} label="3. Результат" note={current.result_note} />
          </div>
          <Video base={mediaBase} path={current.video} />
          {current.description && <p className="pre">{current.description}</p>}
          {usedIn(current.id).length > 0 && (
            <section>
              <div className="muted small">Используется в стратах</div>
              <div className="chips" style={{ marginTop: 6 }}>
                {usedIn(current.id).map((s) => (
                  <button key={s.id} className="chip" onClick={() => open('strat', s.id)}>{s.side} · {s.name}</button>
                ))}
              </div>
            </section>
          )}
        </Modal>
      )}

      {top?.type === 'strat' && current && (
        <Modal
          title={current.name}
          headExtra={linkBtn}
          onClose={closeAll}
          onBack={below ? back : undefined}
          backLabel={backLabel}
          footer={<>
            <span className="muted small" style={{ marginRight: 'auto', alignSelf: 'center' }}>{current.author ? `добавил ${current.author}` : ''}</span>
            <button className="btn danger" onClick={() => remove('strat', current)}>Удалить</button>
            <button className="btn" onClick={() => setEdit({ type: 'strat', item: current })}>Редактировать</button>
          </>}
        >
          <div className="ltags"><SideTag side={current.side} /><EcoTag eco={current.economy} /><span className="tag">{STRAT_KINDS[current.kind] || current.kind}</span></div>
          {(Object.keys(current.radar?.players || {}).length > 0 || (current.radar?.nades || []).length > 0) ? (
            <section>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <h3 style={{ flex: 1 }}>Схема на радаре</h3>
                <button className="btn ghost small" onClick={() => setDraw({ strat: current, value: current.radar })}>Изменить схему</button>
              </div>
              <RadarView map={map.id} radar={current.radar} />
            </section>
          ) : (
            <button className="radar-cta" onClick={() => setDraw({ strat: current, value: {} })} style={{ '--img': `url(/maps/${map.id}-radar.webp)` }}>
              <span className="rc-img" />
              <span><b>Нарисовать схему на радаре</b><br /><span className="muted small">кто куда идёт и куда летят гранаты — команда увидит анимацию</span></span>
            </button>
          )}
          <TimelineView timeline={current.timeline} lineupsById={byId} onOpenLineup={(l) => { setOpenN((o) => (o.includes(l.id) ? o : [...o, l.id])); setTimeout(() => document.getElementById(`sn-${l.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); }} />
          {current.plan && <section><h3>План</h3><p className="pre">{current.plan}</p></section>}
          {current.roles && <section><h3>Роли</h3><p className="pre">{current.roles}</p></section>}
          {stratNades(current).length > 0 && (
            <section className="sn">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h3 style={{ flex: 1 }}>Гранаты в этой страте · {stratNades(current).length}</h3>
                <button className="btn ghost small" onClick={() => setOpenN(openN.length ? [] : stratNades(current).map((l) => l.id))}>{openN.length ? 'Свернуть все' : 'Раскрыть все'}</button>
              </div>
              {stratNades(current).map((l) => {
                const isOpen = openN.includes(l.id);
                const thumb = mediaUrl(mediaBase, l.result_img || l.aim_img || l.pos_img);
                return (
                  <article key={l.id} id={`sn-${l.id}`} className={`snl${isOpen ? ' open' : ''}`} style={{ '--nc': NADES[l.nade]?.color }}>
                    <button className="snh" onClick={() => toggleN(l.id)} aria-expanded={isOpen}>
                      {thumb ? <img className="snthumb" src={thumb} alt="" loading="lazy" /> : <span className="snthumb" />}
                      <span className="sntitle">
                        <b>{l.title}</b>
                        <span className="ltags"><NadeTag nade={l.nade} />{l.throw_type && <span className="tag">{l.throw_type}</span>}
                          {whoThrows(current, l.id).map((w) => <Nick key={w} who={w} />)}</span>
                      </span>
                      <span className="snchev" aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
                    </button>
                    {isOpen && (
                      <div className="snbody">
                        <div className="grid3">
                          <Shot base={mediaBase} path={l.pos_img} label="Где встать" note={l.pos_note} />
                          <Shot base={mediaBase} path={l.aim_img} label="Куда целиться" note={l.aim_note} />
                          <Shot base={mediaBase} path={l.result_img} label="Результат" note={l.result_note} />
                        </div>
                        {l.description && <p className="pre small">{l.description}</p>}
                        {l.video && <VideoLink base={mediaBase} path={l.video} />}
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          )}
          {current.image && <Shot base={mediaBase} path={current.image} label="Схема" />}
          <Video base={mediaBase} path={current.video} />
        </Modal>
      )}

      {draw && (
        <Modal title={`Схема · ${draw.strat.name}`} onClose={() => setDraw(null)}
          footer={<>
            <button className="btn ghost" onClick={() => setDraw(null)}>Отмена</button>
            <button className="btn pri" disabled={drawBusy} onClick={async () => {
              setDrawBusy(true);
              const r = await fetch(`/api/strats/${draw.strat.id}`, {
                method: 'PUT', headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ ...draw.strat, radar: draw.value }),
              });
              setDrawBusy(false);
              if (r.ok) { setDraw(null); router.refresh(); }
            }}>{drawBusy ? 'Сохраняю…' : 'Сохранить схему'}</button>
          </>}>
          <RadarEditor map={map.id} value={draw.value} onChange={(v) => setDraw((d) => ({ ...d, value: v }))}
            people={[...new Set([...ROSTER, ...nicks])]} />
        </Modal>
      )}

      {radar && (
        <Modal title={`Радар · ${map.name}`} onClose={() => setRadar(false)}>
          <img src={`/maps/${map.id}-radar.webp`} alt={`Радар ${map.name}`} style={{ width: '100%', maxWidth: 720, justifySelf: 'center', background: '#0b0e12', borderRadius: 12 }} />
        </Modal>
      )}

      {edit?.type === 'lineup' && (
        <LineupForm map={map} base={mediaBase} initial={edit.item} onClose={() => setEdit(null)} onSaved={saved} />
      )}
      {edit?.type === 'strat' && (
        <StratForm map={map} base={mediaBase} lineups={lineups} nicks={nicks} initial={edit.item} onClose={() => setEdit(null)} onSaved={saved} />
      )}

      <style>{`
        .hero{position:relative;background:linear-gradient(90deg,rgba(13,16,21,.95) 0%,rgba(13,16,21,.6) 55%,rgba(13,16,21,.25) 100%),var(--img) center/cover;border-bottom:1px solid var(--line)}
        .hero-in{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding-top:clamp(22px,4vw,44px);padding-bottom:clamp(18px,3vw,30px)}
        .hero-ic{width:56px;height:56px;object-fit:contain}
        .hero h1{font-size:clamp(34px,6vw,56px);text-shadow:0 2px 12px rgba(0,0,0,.6)}
        .hero-st{color:#d4dae3;font-weight:600}
        .bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
        .seg{display:inline-flex;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:4px;gap:4px}
        .seg button{appearance:none;border:0;background:transparent;color:var(--mute);font:600 15px var(--f-body);padding:8px 16px;border-radius:9px;cursor:pointer;min-height:40px}
        .seg button b{margin-left:4px;color:inherit;opacity:.7}
        .seg button.on{background:var(--ink);color:var(--bg)}
        .filters{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:20px}
        .fch[style]{display:inline-flex;align-items:center;gap:6px}.fdot{width:9px;height:9px;border-radius:50%;background:var(--cc)}
        .fch[style].on{background:var(--cc);border-color:var(--cc);color:#0d1015}.fch[style].on .fdot{background:#0d1015}
        .lgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
        .lcard,.scard{appearance:none;text-align:left;color:inherit;font:inherit;cursor:pointer;padding:0;display:flex;flex-direction:column;transition:border-color .15s,transform .15s;border-top:3px solid var(--nc)}
        .lcard:hover,.scard:hover{border-color:var(--nc);transform:translateY(-1px)}
        .lcard img,.noimg{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#0b0e12}
        .noimg{display:grid;place-items:center;color:var(--mute);font-size:13px}
        .lbody{padding:12px 14px 14px;display:grid;gap:6px}
        .ltags{display:flex;flex-wrap:wrap;gap:6px}
        .sgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
        .scard{padding:16px;gap:8px}
        .clamp{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:0;white-space:pre-line}
        .pre{white-space:pre-wrap;margin:6px 0 0}
        .empty .btn{margin-left:8px}
        .pn{display:flex;align-items:center;gap:2px}.pn .btn{font-size:22px;padding:0 12px}
        .gl{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin-top:8px}
        .glc{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:0;display:grid}
        .glc:hover{border-color:var(--t)}
        .glc img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
        .glc span{padding:8px 10px;font-size:14px;font-weight:600;display:flex;gap:6px;flex-wrap:wrap;align-items:center}
        .radar-cta{all:unset;box-sizing:border-box;cursor:pointer;display:flex;gap:14px;align-items:center;padding:10px;border:1px dashed var(--line);border-radius:12px;background:var(--panel2)}
        .radar-cta:hover{border-color:var(--t)}.radar-cta:focus-visible{outline:2px solid var(--ct)}
        .rc-img{width:84px;height:84px;flex:none;border-radius:8px;background:#0b0e12 var(--img) center/contain no-repeat}
        .sn{display:grid;gap:8px}
        .snl{border:1px solid var(--line);border-left:4px solid var(--nc);border-radius:10px;background:var(--panel2);scroll-margin-top:80px;overflow:hidden}
        .snh{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:12px;padding:8px 12px 8px 8px;cursor:pointer}
        .snh:hover{background:rgba(255,255,255,.03)}.snh:focus-visible{outline:2px solid var(--ct);outline-offset:-2px}
        .snthumb{width:72px;height:40px;object-fit:cover;border-radius:6px;background:#0b0e12;flex:none;display:block}
        .sntitle{flex:1;display:grid;gap:4px;min-width:0}.sntitle b{font-size:15px}
        .snchev{font-size:18px;color:var(--mute)}
        .snbody{padding:4px 12px 14px;display:grid;gap:10px}
        .btn.small{min-height:30px;font-size:13px;padding:0 10px}
        @media(max-width:600px){.hero-ic{width:40px;height:40px}.pn .muted{display:none}}
      `}</style>
    </>
  );
}
