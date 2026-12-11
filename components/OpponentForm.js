'use client';
import { useState } from 'react';
import Modal from './Modal';
import { OPP_ROLES, THREAT } from '@/lib/constants';

export default function OpponentForm({ initial, onClose, onSaved }) {
  const [f, setF] = useState(() => ({
    name: '', tag: '', link: '', notes: '',
    players: [{ nick: '', role: '' }, { nick: '', role: '' }, { nick: '', role: '' }, { nick: '', role: '' }, { nick: '', role: '' }],
    ...(initial || {}),
  }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const setP = (i, k, v) => setF((p) => ({ ...p, players: p.players.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));

  async function save() {
    setBusy(true); setErr('');
    const r = await fetch(initial?.id ? `/api/opponents/${initial.id}` : '/api/opponents', {
      method: initial?.id ? 'PUT' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(f),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || 'Не сохранилось');
    onSaved(j);
  }

  return (
    <Modal
      title={initial?.id ? 'Редактировать соперника' : 'Новый соперник'}
      onClose={onClose}
      footer={<>
        {err && <span className="err" style={{ marginRight: 'auto', alignSelf: 'center' }}>{err}</span>}
        <button className="btn ghost" onClick={onClose}>Отмена</button>
        <button className="btn pri" onClick={save} disabled={busy || !f.name.trim()}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
      </>}
    >
      <div className="grid3">
        <label className="f" style={{ gridColumn: 'span 2' }}>Команда<input value={f.name} onChange={set('name')} placeholder="Team Spirit Academy" autoFocus /></label>
        <label className="f">Тег<input value={f.tag || ''} onChange={set('tag')} placeholder="TSA" /></label>
      </div>
      <label className="f">Ссылка (HLTV / FACEIT / Liquipedia)<input value={f.link || ''} onChange={set('link')} placeholder="https://…" /></label>
      <div className="muted small">Игроки</div>
      <datalist id="opp-roles">{OPP_ROLES.map((r) => <option key={r} value={r} />)}</datalist>
      <div style={{ display: 'grid', gap: 6 }}>
        {f.players.map((p, i) => (
          <div key={i} className="oprow">
            <input value={p.nick || ''} onChange={(e) => setP(i, 'nick', e.target.value)} placeholder={`ник ${i + 1}`} aria-label="Ник" />
            <input value={p.role || ''} onChange={(e) => setP(i, 'role', e.target.value)} placeholder="роль" list="opp-roles" aria-label="Роль" />
            <div className="chips op-th">
              {Object.entries(THREAT).map(([k, v]) => (
                <button type="button" key={k} className={`chip thc${p.threat === k ? ' on' : ''}`} style={{ '--cc': v.color }}
                  onClick={() => setP(i, 'threat', p.threat === k ? null : k)}>{v.label}</button>
              ))}
            </div>
            <button type="button" className="btn ghost danger op-x" aria-label="Убрать игрока" onClick={() => setF((x) => ({ ...x, players: x.players.filter((_, j) => j !== i) }))}>✕</button>
            <input className="op-w" value={p.pos_t || ''} onChange={(e) => setP(i, 'pos_t', e.target.value)} placeholder="позиция за T: лёрк B" aria-label="Позиция за T" />
            <input className="op-w" value={p.pos_ct || ''} onChange={(e) => setP(i, 'pos_ct', e.target.value)} placeholder="позиция за CT: якорь A" aria-label="Позиция за CT" />
            <input className="op-n" value={p.notes || ''} onChange={(e) => setP(i, 'notes', e.target.value)} placeholder="привычки: пикает мид с AWP в начале раунда…" aria-label="Заметка" />
          </div>
        ))}
        <button type="button" className="btn" style={{ justifySelf: 'start' }} onClick={() => setF((x) => ({ ...x, players: [...x.players, { nick: '', role: '' }] }))}>+ Игрок</button>
      </div>
      <label className="f">Общие заметки
        <textarea value={f.notes || ''} onChange={set('notes')} placeholder={'Банят Nuke, пикают Mirage\nЛюбят форсить после проигранной пистолетки…'} />
      </label>
      <style>{`.oprow{display:grid;grid-template-columns:minmax(0,1fr) 120px minmax(0,1.6fr) auto;gap:6px;padding-bottom:10px;border-bottom:1px solid var(--line)}
        .op-w{grid-column:span 2}.op-n{grid-column:1/-1}
        .thc{min-height:36px;padding:4px 10px;font-size:13px}.thc.on{background:var(--cc);border-color:var(--cc);color:#0d1015}
        @media(max-width:700px){.oprow{grid-template-columns:minmax(0,1fr) 110px auto}.op-th{grid-column:1/-1;grid-row:2}.op-x{grid-column:3;grid-row:1}.op-w{grid-column:1/-1}}`}</style>
    </Modal>
  );
}
