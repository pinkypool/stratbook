'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from './Modal';
import OpponentForm from './OpponentForm';
import MoveForm from './MoveForm';
import { Shot, Video } from './Media';
import { MAPS, MOVE_KINDS, SIDES, mapById } from '@/lib/constants';

const mapName = (id) => (id === 'any' ? 'Любая карта' : mapById(id)?.name || id);

export default function OpponentView({ opp, moves, error, mediaBase }) {
  const router = useRouter();
  const [map, setMap] = useState('all');
  const [side, setSide] = useState('all');
  const [player, setPlayer] = useState('all');
  const [view, setView] = useState(null);
  const [edit, setEdit] = useState(null); // {type:'opp'|'move', item}

  const usedMaps = MAPS.filter((m) => moves.some((x) => x.map === m.id));
  const shown = moves.filter((x) =>
    (map === 'all' || x.map === map || x.map === 'any') &&
    (side === 'all' || x.side === side || x.side === 'ANY') &&
    (player === 'all' || (x.players || []).includes(player)));

  // группируем по карте, чтобы перед матчем открыть нужную
  const groups = {};
  shown.forEach((x) => { (groups[x.map] ||= []).push(x); });
  const order = ['any', ...MAPS.map((m) => m.id)].filter((k) => groups[k]);

  function done() { setEdit(null); setView(null); router.refresh(); }
  async function del(url, what, after) {
    if (!window.confirm(`Удалить ${what}? Это нельзя отменить.`)) return;
    const r = await fetch(url, { method: 'DELETE' });
    if (r.ok) after();
  }

  return (
    <main className="wrap" style={{ padding: '26px 0 70px' }}>
      <section className="card ohead">
        <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
          <h1 style={{ flex: 1 }}>{opp.name} {opp.tag && <span className="muted" style={{ fontSize: '.6em' }}>[{opp.tag}]</span>}</h1>
          {opp.link && <a className="btn ghost" href={opp.link} target="_blank" rel="noreferrer">Профиль ↗</a>}
          <button className="btn" onClick={() => setEdit({ type: 'opp', item: opp })}>Редактировать</button>
        </div>
        {(opp.players || []).length > 0 && (
          <div className="roster">
            {opp.players.map((p) => (
              <button key={p.nick} className={`pl${player === p.nick ? ' on' : ''}`} onClick={() => setPlayer(player === p.nick ? 'all' : p.nick)}
                title="Показать мувы этого игрока">
                <b>{p.nick}</b>{p.role && <span className="tag">{p.role}</span>}
                {p.notes && <span className="muted small">{p.notes}</span>}
              </button>
            ))}
          </div>
        )}
        {opp.notes && <p className="pre" style={{ margin: 0 }}>{opp.notes}</p>}
      </section>

      <div className="bar">
        <div className="chips">
          <button className={`chip${map === 'all' ? ' on' : ''}`} onClick={() => setMap('all')}>Все карты</button>
          {(usedMaps.length ? usedMaps : MAPS).map((m) => (
            <button key={m.id} className={`chip${map === m.id ? ' on' : ''}`} onClick={() => setMap(m.id)}>{m.name}</button>
          ))}
        </div>
        <div className="chips">
          {['all', 'T', 'CT'].map((s) => (
            <button key={s} className={`chip${side === s ? ' on' : ''}`} onClick={() => setSide(s)}>{s === 'all' ? 'Обе стороны' : s}</button>
          ))}
        </div>
        <span style={{ flex: 1 }} />
        <button className="btn pri" onClick={() => setEdit({ type: 'move', item: null })}>+ Мув</button>
      </div>
      {player !== 'all' && <p className="small" style={{ marginTop: -6 }}>Показаны мувы игрока <b>{player}</b> · <button className="btn ghost small" onClick={() => setPlayer('all')}>сбросить</button></p>}
      {error && <p className="err">Ошибка базы: {error}</p>}

      {order.length === 0 ? (
        <div className="empty">{moves.length ? 'Ничего по фильтрам.' : 'Мувов пока нет — запиши, что они делают: дефолты, выходы, привычки игроков.'}</div>
      ) : order.map((k) => (
        <section key={k} style={{ marginBottom: 26 }}>
          <h2 style={{ marginBottom: 10 }}>{mapName(k)}</h2>
          <div className="mgrid">
            {groups[k].map((x) => (
              <button key={x.id} className="card mcard" onClick={() => setView(x)}>
                <div className="ltags">
                  <span className={`tag side-${x.side}`}>{SIDES[x.side] || x.side}</span>
                  <span className="tag">{MOVE_KINDS[x.kind] || x.kind}</span>
                  {(x.players || []).map((n) => <span key={n} className="tag">{n}</span>)}
                  {x.video && <span className="tag">▶</span>}
                </div>
                <h3>{x.title}</h3>
                {x.when_text && <div className="muted small">{x.when_text}</div>}
                {x.counter && <div className="small cnt"><b>Контра:</b> {x.counter}</div>}
              </button>
            ))}
          </div>
        </section>
      ))}

      {view && (
        <Modal title={view.title} onClose={() => setView(null)} footer={<>
          <span className="muted small" style={{ marginRight: 'auto', alignSelf: 'center' }}>{view.author ? `добавил ${view.author}` : ''}</span>
          <button className="btn danger" onClick={() => del(`/api/moves/${view.id}`, 'мув', done)}>Удалить</button>
          <button className="btn" onClick={() => setEdit({ type: 'move', item: view })}>Редактировать</button>
        </>}>
          <div className="ltags">
            <span className="tag">{mapName(view.map)}</span>
            <span className={`tag side-${view.side}`}>{SIDES[view.side] || view.side}</span>
            <span className="tag">{MOVE_KINDS[view.kind] || view.kind}</span>
            {(view.players || []).map((n) => <span key={n} className="tag">{n}</span>)}
          </div>
          {view.when_text && <div><b>Когда:</b> {view.when_text}</div>}
          {view.what && <section><h3>Как играют</h3><p className="pre">{view.what}</p></section>}
          {view.counter && <section className="cbox"><h3>Как контрить</h3><p className="pre">{view.counter}</p></section>}
          {view.image && <Shot base={mediaBase} path={view.image} label="Скрин" />}
          <Video base={mediaBase} path={view.video} />
        </Modal>
      )}

      {edit?.type === 'opp' && (
        <OpponentForm initial={opp} onClose={() => setEdit(null)} onSaved={done} />
      )}
      {edit?.type === 'move' && (
        <MoveForm opp={opp} base={mediaBase} initial={edit.item}
          defaults={{ map: map === 'all' ? 'any' : map, side: side === 'all' ? 'T' : side, players: player === 'all' ? [] : [player] }}
          onClose={() => setEdit(null)} onSaved={done} />
      )}

      <div style={{ marginTop: 40 }}>
        <button className="btn ghost danger" onClick={() => del(`/api/opponents/${opp.id}`, `соперника «${opp.name}» со всеми мувами`, () => router.push('/opponents'))}>
          Удалить соперника
        </button>
      </div>

      <style>{`
        .ohead{padding:20px;display:grid;gap:14px;margin-bottom:20px}
        .roster{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}
        .pl{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;background:var(--panel2);border:1px solid var(--line);
          border-radius:10px;padding:10px 12px;display:grid;gap:4px;justify-items:start}
        .pl:hover,.pl.on{border-color:var(--t)}.pl b{font-size:16px}
        .bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px}
        .mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
        .mcard{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:16px;display:grid;gap:8px;align-content:start}
        .mcard:hover{border-color:var(--t)}
        .ltags{display:flex;flex-wrap:wrap;gap:6px}
        .cnt{border-left:3px solid var(--ct);padding-left:8px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
        .cbox{border-left:3px solid var(--ct);padding-left:12px}
        .pre{white-space:pre-wrap;margin:6px 0 0}
        .btn.small{min-height:30px;font-size:13px;padding:0 8px}
      `}</style>
    </main>
  );
}
