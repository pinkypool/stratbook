'use client';
import { useState } from 'react';
import Modal from './Modal';
import Uploader from './Uploader';
import { MAPS, MOVE_KINDS } from '@/lib/constants';

export default function MoveForm({ opp, base, initial, defaults, onClose, onSaved }) {
  const [f, setF] = useState(() => ({
    opponent_id: opp.id, map: 'any', side: 'T', kind: 'tendency', title: '', what: '', counter: '',
    when_text: '', players: [], video: null, image: null, ...(defaults || {}), ...(initial || {}),
  }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v?.target ? v.target.value : v }));
  const togglePlayer = (n) => setF((p) => ({ ...p, players: p.players.includes(n) ? p.players.filter((x) => x !== n) : [...p.players, n] }));

  async function save() {
    setBusy(true); setErr('');
    const r = await fetch(initial?.id ? `/api/moves/${initial.id}` : '/api/moves', {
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
      title={initial?.id ? 'Редактировать мув' : `Мув · ${opp.name}`}
      onClose={onClose}
      footer={<>
        {err && <span className="err" style={{ marginRight: 'auto', alignSelf: 'center' }}>{err}</span>}
        <button className="btn ghost" onClick={onClose}>Отмена</button>
        <button className="btn pri" onClick={save} disabled={busy || !f.title.trim()}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
      </>}
    >
      <label className="f">Что делают (коротко)
        <input value={f.title} onChange={set('title')} placeholder="Раш B после выигранной пистолетки" autoFocus />
      </label>
      <div className="grid3">
        <label className="f">Карта
          <select value={f.map} onChange={set('map')}>
            <option value="any">Любая карта</option>
            {MAPS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <label className="f">Сторона
          <select value={f.side} onChange={set('side')}>
            <option value="T">T</option><option value="CT">CT</option><option value="ANY">Обе</option>
          </select>
        </label>
        <label className="f">Тип
          <select value={f.kind} onChange={set('kind')}>
            {Object.entries(MOVE_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>
      {(opp.players || []).length > 0 && (
        <div style={{ display: 'grid', gap: 6 }}>
          <div className="muted small">Кто из игроков (необязательно)</div>
          <div className="chips">
            {opp.players.map((p) => (
              <button type="button" key={p.nick} className={`chip${f.players.includes(p.nick) ? ' on' : ''}`} onClick={() => togglePlayer(p.nick)}>
                {p.nick}{p.role ? ` · ${p.role}` : ''}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="f">Когда (раунд, экономика, тайминг)
        <input value={f.when_text || ''} onChange={set('when_text')} placeholder="2-й раунд, после проигранной пистолетки / на 1:30" />
      </label>
      <label className="f">Подробно: как именно играют
        <textarea value={f.what || ''} onChange={set('what')} placeholder={'Двое берут мид, AWP на окне…\nСмок в CT на 1:40, флешки над…'} />
      </label>
      <label className="f">Как контрить
        <textarea value={f.counter || ''} onChange={set('counter')} placeholder={'Стакаем B 3 игрока, молик на выход…'} />
      </label>
      <div className="grid2">
        <Uploader label="Скрин / демка-кадр" value={f.image} onChange={set('image')} map="opp" base={base} />
        <Uploader label="Видео (MP4 или ссылка на момент)" value={f.video} onChange={set('video')} map="opp" base={base} accept="video/mp4,video/webm,video/quicktime" allowLink />
      </div>
    </Modal>
  );
}
