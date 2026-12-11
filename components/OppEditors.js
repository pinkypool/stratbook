'use client';
import { useState } from 'react';
import Modal from './Modal';
import ChipPick from './ChipPick';
import { MAPS, POOL_STATUS, POSITION_HINTS } from '@/lib/constants';

// Общий хук сохранения профиля соперника целиком
function useSave(opp, onSaved) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function save(patch) {
    setBusy(true); setErr('');
    const body = { ...opp, ...patch, profile: { ...(opp.profile || {}), ...(patch.profile || {}) } };
    const r = await fetch(`/api/opponents/${opp.id}`, {
      method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || 'Не сохранилось');
    onSaved(j);
  }
  return { busy, err, save };
}

function Foot({ busy, err, onClose, onSave }) {
  return <>
    {err && <span className="err" style={{ marginRight: 'auto', alignSelf: 'center' }}>{err}</span>}
    <button className="btn ghost" onClick={onClose}>Отмена</button>
    <button className="btn pri" onClick={onSave} disabled={busy}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
  </>;
}

export function EditPlan({ opp, onClose, onSaved }) {
  const p = opp.profile || {};
  const [bans, setBans] = useState(p.our_bans || []);
  const [picks, setPicks] = useState(p.our_picks || []);
  const [plan, setPlan] = useState(p.gameplan || '');
  const [notes, setNotes] = useState(opp.notes || '');
  const { busy, err, save } = useSave(opp, onSaved);
  const mapOpts = MAPS.map((m) => ({ value: m.id, label: m.name, color: m.color }));
  return (
    <Modal title="План против них" onClose={onClose}
      footer={<Foot busy={busy} err={err} onClose={onClose} onSave={() => save({ notes, profile: { our_bans: bans, our_picks: picks.filter((x) => !bans.includes(x)), gameplan: plan } })} />}>
      <ChipPick label="🚫 Что баним мы" multi options={mapOpts} value={bans} onChange={setBans} />
      <ChipPick label="✅ Что пикаем мы" multi options={mapOpts.filter((m) => !bans.includes(m.value))} value={picks} onChange={setPicks} />
      <label className="f">🎯 План на игру
        <textarea value={plan} onChange={(e) => setPlan(e.target.value)} style={{ minHeight: 150 }}
          placeholder={'Вето: сначала баним Nuke, пикаем Inferno\nЗа CT против них стакаем B в первых раундах\nЗа T давим мид — их AWP любит пикать…'} />
      </label>
      <label className="f">Заметки по их игре
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} style={{ minHeight: 130 }}
          placeholder={'Что заметили: как играют пистолетки, эко, когда форсят, кто тащит…'} />
      </label>
    </Modal>
  );
}

export function EditPool({ opp, onClose, onSaved }) {
  const p = opp.profile || {};
  const [pool, setPool] = useState(() => Object.fromEntries(MAPS.map((m) => [m.id, { ...(p.map_pool?.[m.id] || {}), status: p.map_pool?.[m.id]?.status || 'unknown', notes: p.map_pool?.[m.id]?.notes || '' }])));
  const [veto, setVeto] = useState(p.veto_notes || '');
  const { busy, err, save } = useSave(opp, onSaved);
  const opts = Object.entries(POOL_STATUS).map(([k, v]) => ({ value: k, label: v.label, color: v.color }));
  return (
    <Modal title="Их пики / баны" onClose={onClose} footer={<Foot busy={busy} err={err} onClose={onClose} onSave={() => save({ profile: { map_pool: pool, veto_notes: veto } })} />}>
      {MAPS.map((m) => (
        <div key={m.id} className="pe-row">
          <div className="pe-map" style={{ '--img': `url(/maps/${m.id}.webp)` }}><b>{m.name}</b></div>
          <div style={{ display: 'grid', gap: 6 }}>
            <ChipPick options={opts} value={pool[m.id].status} onChange={(v) => setPool((x) => ({ ...x, [m.id]: { ...x[m.id], status: v } }))} />
            <input value={pool[m.id].notes} onChange={(e) => setPool((x) => ({ ...x, [m.id]: { ...x[m.id], notes: e.target.value } }))}
              placeholder="заметка по карте" aria-label={`Заметка ${m.name}`} />
          </div>
        </div>
      ))}
      <label className="f">Их вето (как обычно банят и пикают)
        <textarea value={veto} onChange={(e) => setVeto(e.target.value)} placeholder={'BO3: первым баном Nuke, пик Mirage, второй бан Anubis\nBO1: оставляют Inferno'} />
      </label>
      <style>{`.pe-row{display:grid;grid-template-columns:130px minmax(0,1fr);gap:12px;align-items:start;padding-bottom:12px;border-bottom:1px solid var(--line)}
        .pe-map{aspect-ratio:16/9;border-radius:8px;background:linear-gradient(180deg,transparent 30%,rgba(0,0,0,.8)),var(--img) center/cover;display:flex;align-items:flex-end;padding:6px 8px}
        @media(max-width:600px){.pe-row{grid-template-columns:minmax(0,1fr)}.pe-map{aspect-ratio:auto;height:44px}}`}</style>
    </Modal>
  );
}

const blankMatch = () => ({ date: new Date().toLocaleDateString('sv-SE'), vs: '', event: '', map: 'mirage', score: '', result: 'W', link: '', notes: '' });

export function EditMatch({ opp, index, onClose, onSaved }) {
  const list = opp.profile?.matches || [];
  const [m, setM] = useState(() => ({ ...blankMatch(), ...(index != null ? list[index] : {}) }));
  const { busy, err, save } = useSave(opp, onSaved);
  const set = (k) => (e) => setM((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  function submit() {
    const next = [...list];
    if (index != null) next[index] = m; else next.unshift(m);
    next.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    save({ profile: { matches: next } });
  }
  function remove() {
    if (!window.confirm('Удалить матч из истории?')) return;
    save({ profile: { matches: list.filter((_, i) => i !== index) } });
  }
  return (
    <Modal title={index != null ? 'Матч' : 'Новый матч соперника'} onClose={onClose} footer={<>
      {index != null && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={remove}>Удалить</button>}
      <Foot busy={busy} err={err} onClose={onClose} onSave={submit} />
    </>}>
      <div className="grid3">
        <label className="f">Дата<input type="date" value={m.date || ''} onChange={set('date')} /></label>
        <label className="f">Против кого<input value={m.vs || ''} onChange={set('vs')} placeholder="команда или «DNK» если с нами" autoFocus /></label>
        <label className="f">Турнир<input value={m.event || ''} onChange={set('event')} placeholder="FACEIT лига" /></label>
      </div>
      <ChipPick label="Карта" options={MAPS.map((x) => ({ value: x.id, label: x.name, color: x.color }))} value={m.map} onChange={set('map')} />
      <div className="grid2">
        <ChipPick label="Результат соперника" options={[{ value: 'W', label: 'Выиграли', color: '#7fcf6a' }, { value: 'L', label: 'Проиграли', color: '#ff5a5a' }, { value: 'D', label: 'Ничья', color: '#8d98a8' }]} value={m.result} onChange={set('result')} />
        <label className="f">Счёт (их — соперника)<input value={m.score || ''} onChange={set('score')} placeholder="13-9" inputMode="numeric" /></label>
      </div>
      <label className="f">Ссылка (матч на FACEIT / HLTV / демка)<input value={m.link || ''} onChange={set('link')} placeholder="https://…" /></label>
      <label className="f">Что заметили<textarea value={m.notes || ''} onChange={set('notes')} placeholder="Проиграли пистолетку за T и сразу форсили, за CT много стаков на A" /></label>
    </Modal>
  );
}

export function EditPositions({ opp, mapId, onClose, onSaved }) {
  const p = opp.profile || {};
  const cur = p.map_pool?.[mapId] || {};
  const nicks = (opp.players || []).map((x) => x.nick);
  const [pos, setPos] = useState(() => Object.fromEntries(nicks.map((n) => [n, { t: cur.positions?.[n]?.t || '', ct: cur.positions?.[n]?.ct || '' }])));
  const [notes, setNotes] = useState(cur.notes || '');
  const [status, setStatus] = useState(cur.status || 'unknown');
  const { busy, err, save } = useSave(opp, onSaved);
  const m = MAPS.find((x) => x.id === mapId);
  const hints = POSITION_HINTS[mapId] || { ct: [], t: [] };
  const set = (n, k, v) => setPos((x) => ({ ...x, [n]: { ...x[n], [k]: v } }));
  function submit() {
    const pool = { ...(p.map_pool || {}) };
    pool[mapId] = { ...cur, status, notes, positions: pos };
    save({ profile: { map_pool: pool } });
  }
  return (
    <Modal title={`${m?.name}: позиции и пик/бан`} onClose={onClose} footer={<Foot busy={busy} err={err} onClose={onClose} onSave={submit} />}>
      <ChipPick label="Их отношение к карте" options={Object.entries(POOL_STATUS).map(([k, v]) => ({ value: k, label: v.label, color: v.color }))} value={status} onChange={setStatus} />
      {nicks.length === 0 ? (
        <p className="muted">Сначала добавь игроков соперника («Состав и название»).</p>
      ) : (
        <div className="pos-ed">
          {nicks.map((n) => {
            const role = (opp.players || []).find((x) => x.nick === n)?.role;
            return (
              <div key={n} className="pos-r">
                <div className="pos-n"><b>{n}</b>{role && <span className="tag">{role}</span>}</div>
                {[['ct', 'CT', hints.ct], ['t', 'T', hints.t]].map(([k, lab, hs]) => (
                  <div key={k} className="pos-c">
                    <input value={pos[n]?.[k] || ''} onChange={(e) => set(n, k, e.target.value)} placeholder={`за ${lab}`} aria-label={`${n} за ${lab}`}
                      className={`pos-in pos-${lab}`} />
                    <div className="pos-hs">
                      {hs.map((h) => (
                        <button type="button" key={h} className={`chip pos-h-${lab}${pos[n]?.[k] === h ? ' on' : ''}`} onClick={() => set(n, k, pos[n]?.[k] === h ? '' : h)}>{h}</button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
      <label className="f">Заметка по карте<textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="За CT часто меняют расстановку после 3 раундов…" /></label>
      <style>{`.pos-ed{display:grid;gap:14px}
        .pos-r{display:grid;grid-template-columns:120px minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:start;padding-bottom:14px;border-bottom:1px solid var(--line)}
        .pos-n{display:grid;gap:4px;justify-items:start;padding-top:8px}.pos-n b{font-size:16px}
        .pos-c{display:grid;gap:6px}
        .pos-CT{border-color:color-mix(in srgb,var(--ct) 60%,var(--line))}.pos-T{border-color:color-mix(in srgb,var(--t) 60%,var(--line))}
        .pos-hs{display:flex;flex-wrap:wrap;gap:4px}.pos-hs .chip{min-height:30px;padding:3px 9px;font-size:12px}
        .pos-h-CT.on{background:var(--ct);border-color:var(--ct);color:#0d1015}.pos-h-T.on{background:var(--t);border-color:var(--t);color:#0d1015}
        @media(max-width:700px){.pos-r{grid-template-columns:minmax(0,1fr)}.pos-n{padding:0;grid-auto-flow:column;justify-content:start;align-items:center}}`}</style>
    </Modal>
  );
}
