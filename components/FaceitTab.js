'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MAPS, mapById } from '@/lib/constants';

const mName = (id) => mapById(id)?.name || id;

export default function FaceitTab({ opp }) {
  const router = useRouter();
  const f = opp.profile?.faceit;
  const [links, setLinks] = useState(f?.links || (/faceit\.com/.test(opp.link || '') ? opp.link : ''));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [applied, setApplied] = useState('');

  async function run() {
    setBusy(true); setMsg('Собираю матчи с FACEIT… это 10–40 секунд');
    const r = await fetch(`/api/opponents/${opp.id}/faceit`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ links }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.error || 'Не получилось');
    setMsg(j.matches ? `Готово: ${j.matches} карт найдено${j.ai ? ', ИИ разобрал' : ''}` : 'Матчей, где они играли составом, не нашлось');
    router.refresh();
  }

  async function apply(kind) {
    const a = f?.ai || {};
    const profile = { ...(opp.profile || {}) };
    let body = { ...opp, profile };
    if (kind === 'theirs') {
      const pool = { ...(profile.map_pool || {}) };
      MAPS.forEach((m) => {
        const cur = pool[m.id] || {};
        if (a.their_bans?.includes(m.id)) pool[m.id] = { ...cur, status: 'ban' };
        else if (a.their_picks?.includes(m.id)) pool[m.id] = { ...cur, status: 'pick' };
      });
      profile.map_pool = pool;
    }
    if (kind === 'ours') { profile.our_bans = a.our_bans || []; profile.our_picks = (a.our_picks || []).filter((x) => !(a.our_bans || []).includes(x)); }
    if (kind === 'notes') {
      const add = [a.summary, ...(a.players || []).map((p) => `${p.nick}: ${p.note}`), ...(a.tips || []).map((t) => `— ${t}`)].filter(Boolean).join('\n');
      body.notes = [opp.notes, `[FACEIT, ${new Date(f.fetched_at).toLocaleDateString('ru-RU')}]\n${add}`].filter(Boolean).join('\n\n');
    }
    const r = await fetch(`/api/opponents/${opp.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (r.ok) { setApplied(kind); router.refresh(); }
  }

  const maps = Object.entries(f?.maps || {}).sort((a, b) => b[1].played - a[1].played);
  const players = Object.entries(f?.players || {}).sort((a, b) => b[1].kd - a[1].kd);
  const ai = f?.ai;

  return (
    <div className="fc">
      <section className="card fc-in">
        <label className="f">Ссылка на команду на FACEIT — или ссылки на профили игроков (по одной в строке)
          <textarea value={links} onChange={(e) => setLinks(e.target.value)} style={{ minHeight: 80 }}
            placeholder={'https://www.faceit.com/ru/teams/…\nили\nhttps://www.faceit.com/ru/players/ник1\nhttps://www.faceit.com/ru/players/ник2'} />
        </label>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn pri" onClick={run} disabled={busy || !links.trim()}>{busy ? 'Собираю…' : f ? 'Обновить с FACEIT' : 'Подтянуть с FACEIT'}</button>
          {msg && <span className={/Не |не задан|ошиб/i.test(msg) ? 'err' : 'muted small'}>{msg}</span>}
          {f?.fetched_at && !msg && <span className="muted small">Обновлено {new Date(f.fetched_at).toLocaleString('ru-RU')}</span>}
        </div>
        <p className="muted small" style={{ margin: 0 }}>Берутся последние матчи, где играли минимум трое из них вместе. Ничего не перезаписывается само — ниже кнопки «применить».</p>
      </section>

      {f && (
        <>
          {ai && !ai.error && (
            <section className="card fc-ai">
              <h3>Разбор ИИ</h3>
              {ai.summary && <p className="pre" style={{ margin: 0 }}>{ai.summary}</p>}
              <div className="grid2">
                <div className="fc-sug">
                  <div><span className="lbl" style={{ color: '#ff8080' }}>Они банят:</span> {ai.their_bans?.map(mName).join(', ') || '—'}</div>
                  <div><span className="lbl" style={{ color: '#7fcf6a' }}>Они пикают:</span> {ai.their_picks?.map(mName).join(', ') || '—'}</div>
                  <button className="btn small" onClick={() => apply('theirs')}>{applied === 'theirs' ? 'Применено' : 'Применить к их пикам/банам'}</button>
                </div>
                <div className="fc-sug">
                  <div><span className="lbl">Нам банить:</span> {ai.our_bans?.map(mName).join(', ') || '—'}</div>
                  <div><span className="lbl">Нам пикать:</span> {ai.our_picks?.map(mName).join(', ') || '—'}</div>
                  <button className="btn small" onClick={() => apply('ours')}>{applied === 'ours' ? 'Применено' : 'Применить к нашему плану'}</button>
                </div>
              </div>
              {ai.players?.length > 0 && (
                <ul className="fc-list">{ai.players.map((p, i) => <li key={i}><b>{p.nick}</b> — {p.note}</li>)}</ul>
              )}
              {ai.tips?.length > 0 && <ul className="fc-list">{ai.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>}
              <button className="btn small" style={{ justifySelf: 'start' }} onClick={() => apply('notes')}>{applied === 'notes' ? 'Добавлено в заметки' : 'Добавить разбор в заметки'}</button>
            </section>
          )}
          {ai?.error && <p className="err">{ai.error}</p>}

          <div className="grid2">
            <section className="card fc-t">
              <h3>Карты · последние матчи</h3>
              {maps.length === 0 ? <div className="muted small">нет данных</div> : (
                <table className="ftab">
                  <thead><tr><th>Карта</th><th>Игр</th><th>W-L</th><th>Винрейт</th><th>Раунды</th></tr></thead>
                  <tbody>{maps.map(([id, m]) => (
                    <tr key={id}><td><b>{mName(id)}</b></td><td>{m.played}</td><td>{m.w}-{m.l}</td>
                      <td><span className="wr" style={{ '--w': `${Math.round((m.w / m.played) * 100)}%` }}>{Math.round((m.w / m.played) * 100)}%</span></td>
                      <td className="muted">{m.rf}:{m.ra}</td></tr>
                  ))}</tbody>
                </table>
              )}
              <div className="muted small">Не сыграли ни разу: {MAPS.filter((m) => !f.maps?.[m.id]).map((m) => m.name).join(', ') || '—'}</div>
            </section>
            <section className="card fc-t">
              <h3>Игроки</h3>
              {players.length === 0 ? <div className="muted small">нет данных</div> : (
                <table className="ftab">
                  <thead><tr><th>Ник</th><th>Карт</th><th>K/D</th><th>ADR</th><th>HS%</th></tr></thead>
                  <tbody>{players.map(([n, x]) => (
                    <tr key={n}><td><b>{n}</b></td><td>{x.maps}</td><td>{x.kd}</td><td>{x.adr}</td><td>{x.hs}</td></tr>
                  ))}</tbody>
                </table>
              )}
            </section>
          </div>

          <section className="card fc-t">
            <h3>Матчи · {f.matches?.length || 0}</h3>
            <div className="fc-m">
              {(f.matches || []).map((m, i) => (
                <div key={i} className="fc-mr">
                  <span className="fres" style={{ background: m.result === 'W' ? '#7fcf6a' : '#ff5a5a' }}>{m.result}</span>
                  <span><b>{mName(m.map)}</b> {m.score} <span className="muted">vs {m.vs}</span></span>
                  <span className="muted small">{m.date}{m.event ? ` · ${m.event}` : ''}</span>
                  {m.link && /^https:\/\//.test(m.link) && <a className="btn ghost small" href={m.link} target="_blank" rel="noreferrer">Матч ↗</a>}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <style>{`
        .fc{display:grid;gap:12px}
        .fc-in,.fc-ai,.fc-t{padding:14px 16px;display:grid;gap:10px;align-content:start}
        .fc-ai{border-left:4px solid var(--t)}
        .fc-sug{background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;display:grid;gap:6px;justify-items:start}
        .fc-list{margin:0;padding-left:18px;display:grid;gap:4px}
        .lbl{font-weight:700;font-size:13px}
        .ftab{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
        .ftab th{text-align:left;font-size:12px;color:var(--mute);padding:5px 6px;border-bottom:1px solid var(--line)}
        .ftab td{padding:7px 6px;border-bottom:1px solid var(--line)}
        .wr{display:inline-block;min-width:60px;padding:1px 6px;border-radius:4px;background:linear-gradient(90deg,rgba(127,207,106,.35) var(--w),rgba(255,90,90,.18) var(--w))}
        .fc-m{display:grid;gap:6px}
        .fc-mr{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid var(--line)}
        .fres{width:24px;height:24px;border-radius:5px;display:grid;place-items:center;font-weight:800;font-size:12px;color:#0d1015}
        .btn.small{min-height:30px;font-size:13px;padding:0 10px}
      `}</style>
    </div>
  );
}
