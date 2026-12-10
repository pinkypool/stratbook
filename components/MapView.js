'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from './Modal';
import LineupForm from './LineupForm';
import StratForm from './StratForm';
import { Shot, Video } from './Media';
import { TimelineView, Nick } from './Timeline';
import { NADES, SIDES, STRAT_KINDS } from '@/lib/constants';
import { mediaUrl } from '@/lib/upload';

function NadeTag({ nade }) {
  const n = NADES[nade] || { label: nade, color: '#999' };
  return <span className="tag"><span className="dot" style={{ background: n.color }} />{n.label}</span>;
}
function SideTag({ side }) {
  return <span className={`tag side-${side}`}>{SIDES[side] || side}</span>;
}

export default function MapView({ map, lineups, strats, error, mediaBase }) {
  const router = useRouter();
  const [tab, setTab] = useState('lineups');
  const [side, setSide] = useState('all');
  const [nade, setNade] = useState('all');
  const [q, setQ] = useState('');
  const [view, setView] = useState(null); // {type, item}
  const [edit, setEdit] = useState(null); // {type, item|null}

  const byId = useMemo(() => Object.fromEntries(lineups.map((l) => [l.id, l])), [lineups]);
  const nicks = useMemo(() => {
    const set = new Set();
    strats.forEach((s) => (s.timeline || []).forEach((x) => x.who && set.add(x.who)));
    lineups.forEach((l) => l.author && set.add(l.author));
    try {
      const m = document.cookie.match(/(?:^|; )sb_nick=([^;]*)/);
      if (m) set.add(decodeURIComponent(decodeURIComponent(m[1])));
    } catch {}
    set.delete('player');
    return [...set].sort();
  }, [strats, lineups]);
  const ql = q.trim().toLowerCase();
  const match = (...xs) => !ql || xs.some((x) => (Array.isArray(x) ? x.join(' ') : x || '').toLowerCase().includes(ql));

  const shownL = lineups.filter((l) =>
    (side === 'all' || l.side === side || l.side === 'ANY') &&
    (nade === 'all' || l.nade === nade) &&
    match(l.title, l.from_spot, l.to_spot, l.pos_note, l.aim_note, l.result_note, l.description, l.tags, l.throw_type));
  const shownS = strats.filter((s) => (side === 'all' || s.side === side) &&
    match(s.name, s.plan, s.roles, (s.timeline || []).map((x) => `${x.who || ''} ${x.action || ''}`)));

  async function remove(type, item) {
    const what = type === 'lineup' ? `раскидку «${item.title}»` : `страту «${item.name}»`;
    if (!window.confirm?.(`Удалить ${what}? Это нельзя отменить.`)) return;
    const r = await fetch(`/api/${type === 'lineup' ? 'lineups' : 'strats'}/${item.id}`, { method: 'DELETE' });
    if (r.ok) { setView(null); router.refresh(); }
  }
  function saved() { setEdit(null); setView(null); router.refresh(); }

  return (
    <main className="wrap" style={{ padding: '22px 0 70px' }}>
      <div className="bar">
        <div className="chips" role="tablist">
          <button className={`chip${tab === 'lineups' ? ' on' : ''}`} onClick={() => setTab('lineups')}>Раскидки · {lineups.length}</button>
          <button className={`chip${tab === 'strats' ? ' on' : ''}`} onClick={() => setTab('strats')}>Стратки · {strats.length}</button>
        </div>
        <span style={{ flex: 1 }} />
        <button className="btn pri" onClick={() => setEdit({ type: tab === 'lineups' ? 'lineup' : 'strat', item: null })}>
          + {tab === 'lineups' ? 'Раскидка' : 'Страта'}
        </button>
      </div>

      <div className="filters">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск: окно, A-сайт, тег…" style={{ maxWidth: 320 }} />
        <div className="chips">
          {['all', 'T', 'CT'].map((s) => (
            <button key={s} className={`chip fch${side === s ? ' on' : ''}`} style={s === 'all' ? undefined : { '--cc': s === 'T' ? '#ff8a1f' : '#5ea8f0' }} onClick={() => setSide(s)}>{s === 'all' ? 'Все стороны' : s}</button>
          ))}
        </div>
        {tab === 'lineups' && (
          <div className="chips">
            <button className={`chip${nade === 'all' ? ' on' : ''}`} onClick={() => setNade('all')}>Все гранаты</button>
            {Object.entries(NADES).map(([k, v]) => (
              <button key={k} className={`chip fch${nade === k ? ' on' : ''}`} style={{ '--cc': v.color }} onClick={() => setNade(k)}>
                <span className="fdot" />{v.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <p className="err">Ошибка базы: {error}</p>}

      {tab === 'lineups' && (shownL.length === 0 ? (
        <div className="empty">{lineups.length ? 'Ничего не нашлось по фильтрам.' : 'Раскидок пока нет — добавь первую: три скрина и, если есть, видео.'}</div>
      ) : (
        <div className="lgrid">
          {shownL.map((l) => {
            const thumb = mediaUrl(mediaBase, l.aim_img || l.result_img || l.pos_img);
            return (
              <button key={l.id} className="card lcard" onClick={() => setView({ type: 'lineup', item: l })}>
                {thumb ? <img src={thumb} alt="" loading="lazy" /> : <div className="noimg">нет скрина</div>}
                <div className="lbody">
                  <div className="ltags"><NadeTag nade={l.nade} /><SideTag side={l.side} />{l.throw_type && <span className="tag">{l.throw_type}</span>}{l.video && <span className="tag">▶ видео</span>}</div>
                  <h3>{l.title}</h3>
                </div>
              </button>
            );
          })}
        </div>
      ))}

      {tab === 'strats' && (shownS.length === 0 ? (
        <div className="empty">{strats.length ? 'Ничего не нашлось.' : 'Страт пока нет — опиши первую и привяжи к ней гранаты.'}</div>
      ) : (
        <div className="sgrid">
          {shownS.map((s) => (
            <button key={s.id} className="card scard" onClick={() => setView({ type: 'strat', item: s })}>
              <div className="ltags"><SideTag side={s.side} /><span className="tag">{STRAT_KINDS[s.kind] || s.kind}</span>
                {s.lineup_ids?.length > 0 && <span className="tag">{s.lineup_ids.length} гранат</span>}</div>
              <h3>{s.name}</h3>
              {(s.timeline || []).length > 0 && (
                <div className="ltags">{[...new Set(s.timeline.map((x) => x.who).filter(Boolean))].map((w) => <Nick key={w} who={w} />)}</div>
              )}
              {s.plan && <p className="muted small clamp">{s.plan}</p>}
            </button>
          ))}
        </div>
      ))}

      {view?.type === 'lineup' && (
        <Modal title={view.item.title} onClose={() => setView(null)} footer={<>
          <span className="muted small" style={{ marginRight: 'auto', alignSelf: 'center' }}>{view.item.author ? `добавил ${view.item.author}` : ''}</span>
          <button className="btn danger" onClick={() => remove('lineup', view.item)}>Удалить</button>
          <button className="btn" onClick={() => setEdit({ type: 'lineup', item: view.item })}>Редактировать</button>
        </>}>
          <div className="ltags"><NadeTag nade={view.item.nade} /><SideTag side={view.item.side} />
            {view.item.throw_type && <span className="tag">{view.item.throw_type}</span>}
            {(view.item.tags || []).map((t) => <span key={t} className="tag">#{t}</span>)}</div>
          <div className="grid3">
            <Shot base={mediaBase} path={view.item.pos_img} label="1. Где встать" note={view.item.pos_note} />
            <Shot base={mediaBase} path={view.item.aim_img} label="2. Куда целиться" note={view.item.aim_note} />
            <Shot base={mediaBase} path={view.item.result_img} label="3. Результат" note={view.item.result_note} />
          </div>
          <Video base={mediaBase} path={view.item.video} />
          {view.item.description && <p className="pre">{view.item.description}</p>}
        </Modal>
      )}

      {view?.type === 'strat' && (
        <Modal title={view.item.name} onClose={() => setView(null)} footer={<>
          <span className="muted small" style={{ marginRight: 'auto', alignSelf: 'center' }}>{view.item.author ? `добавил ${view.item.author}` : ''}</span>
          <button className="btn danger" onClick={() => remove('strat', view.item)}>Удалить</button>
          <button className="btn" onClick={() => setEdit({ type: 'strat', item: view.item })}>Редактировать</button>
        </>}>
          <div className="ltags"><SideTag side={view.item.side} /><span className="tag">{STRAT_KINDS[view.item.kind] || view.item.kind}</span></div>
          <TimelineView timeline={view.item.timeline} lineupsById={byId} onOpenLineup={(l) => setView({ type: 'lineup', item: l })} />
          {view.item.plan && <section><h3>План</h3><p className="pre">{view.item.plan}</p></section>}
          {view.item.roles && <section><h3>Роли</h3><p className="pre">{view.item.roles}</p></section>}
          {view.item.lineup_ids?.length > 0 && (
            <section>
              <h3>Гранаты</h3>
              <div className="chips" style={{ marginTop: 8 }}>
                {view.item.lineup_ids.map((id) => byId[id] ? (
                  <button key={id} className="chip" onClick={() => setView({ type: 'lineup', item: byId[id] })}>
                    {NADES[byId[id].nade]?.label} · {byId[id].title}
                  </button>
                ) : null)}
              </div>
            </section>
          )}
          {view.item.image && <Shot base={mediaBase} path={view.item.image} label="Схема" />}
          <Video base={mediaBase} path={view.item.video} />
        </Modal>
      )}

      {edit?.type === 'lineup' && (
        <LineupForm map={map} base={mediaBase} initial={edit.item} onClose={() => setEdit(null)} onSaved={saved} />
      )}
      {edit?.type === 'strat' && (
        <StratForm map={map} base={mediaBase} lineups={lineups} nicks={nicks} initial={edit.item} onClose={() => setEdit(null)} onSaved={saved} />
      )}

      <style>{`
        .bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
        .fch[style]{display:inline-flex;align-items:center;gap:6px}.fdot{width:9px;height:9px;border-radius:50%;background:var(--cc)}
        .fch[style].on{background:var(--cc);border-color:var(--cc);color:#0d1015}.fch[style].on .fdot{background:#0d1015}
        .filters{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:20px}
        .lgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
        .lcard,.scard{appearance:none;text-align:left;color:inherit;font:inherit;cursor:pointer;padding:0;display:flex;flex-direction:column;transition:border-color .15s}
        .lcard:hover,.scard:hover{border-color:var(--t)}
        .lcard img,.noimg{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#0b0e12}
        .noimg{display:grid;place-items:center;color:var(--mute);font-size:13px}
        .lbody{padding:12px 14px 14px;display:grid;gap:6px}
        .ltags{display:flex;flex-wrap:wrap;gap:6px}
        .sgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
        .scard{padding:16px;gap:8px}
        .clamp{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:0;white-space:pre-line}
        .pre{white-space:pre-wrap;margin:6px 0 0}
      `}</style>
    </main>
  );
}
