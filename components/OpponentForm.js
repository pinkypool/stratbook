'use client';
import { useState } from 'react';
import Modal from './Modal';
import { OPP_ROLES } from '@/lib/constants';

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
      <div className="muted small">Игроки (позиции на картах задаются во вкладке «Карты»)</div>
      <datalist id="opp-roles">{OPP_ROLES.map((r) => <option key={r} value={r} />)}</datalist>
      <div style={{ display: 'grid', gap: 6 }}>
        {f.players.map((p, i) => (
          <div key={i} className="oprow">
            <input value={p.nick || ''} onChange={(e) => setP(i, 'nick', e.target.value)} placeholder={`ник ${i + 1}`} aria-label="Ник" />
            <input value={p.role || ''} onChange={(e) => setP(i, 'role', e.target.value)} placeholder="роль" list="opp-roles" aria-label="Роль" />
            <button type="button" className="btn ghost danger op-x" aria-label="Убрать игрока" onClick={() => setF((x) => ({ ...x, players: x.players.filter((_, j) => j !== i) }))}>✕</button>
            <input className="op-n" value={p.notes || ''} onChange={(e) => setP(i, 'notes', e.target.value)} placeholder="заметка по игроку: любит пикать мид с AWP…" aria-label="Заметка" />
          </div>
        ))}
        <button type="button" className="btn" style={{ justifySelf: 'start' }} onClick={() => setF((x) => ({ ...x, players: [...x.players, { nick: '', role: '' }] }))}>+ Игрок</button>
      </div>
      <label className="f">Общие заметки
        <textarea value={f.notes || ''} onChange={set('notes')} placeholder={'Банят Nuke, пикают Mirage\nЛюбят форсить после проигранной пистолетки…'} />
      </label>
      <style>{`.oprow{display:grid;grid-template-columns:minmax(0,1fr) 130px minmax(0,2fr) auto;gap:6px}
        @media(max-width:700px){.oprow{grid-template-columns:minmax(0,1fr) 110px auto;padding-bottom:8px;border-bottom:1px solid var(--line)}.op-n{grid-column:1/-1;grid-row:2}}`}</style>
    </Modal>
  );
}
