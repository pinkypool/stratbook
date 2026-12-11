'use client';
import { useState } from 'react';
import Modal from './Modal';
import Uploader from './Uploader';
import { MAPS, MOVE_KINDS, SIDE_OPTS, ECONOMY } from '@/lib/constants';
import ChipPick from './ChipPick';

export default function MoveForm({ opp, base, initial, defaults, onClose, onSaved }) {
  const [f, setF] = useState(() => ({
    opponent_id: opp.id, map: 'any', side: 'T', kind: 'default', economy: 'buy', title: '', what: '', counter: '',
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
      title={initial?.id ? 'Их мув / раунд' : `Новый мув · ${opp.name}`}
      onClose={onClose}
      footer={<>
        {err && <span className="err" style={{ marginRight: 'auto', alignSelf: 'center' }}>{err}</span>}
        <button className="btn ghost" onClick={onClose}>Отмена</button>
        <button className="btn pri" onClick={save} disabled={busy || !f.title.trim()}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
      </>}
    >
      <label className="f">Что делают (коротко)
        <input value={f.title} onChange={set('title')} placeholder={f.side === 'CT' ? 'Стак A 3 игрока после проигранного раунда' : 'Сплит B через мид и ап'} autoFocus />
      </label>
      <ChipPick label="Карта" options={[{ value: 'any', label: 'Любая' }, ...MAPS.map((m) => ({ value: m.id, label: m.name, color: m.color }))]} value={f.map} onChange={set('map')} />
      <ChipPick label="Они играют за" options={SIDE_OPTS} value={f.side === 'ANY' ? 'T' : f.side} onChange={set('side')} />
      <ChipPick label="Раунд" options={Object.entries(ECONOMY).map(([k, v]) => ({ value: k, label: v.label, color: v.color }))} value={f.economy || 'buy'} onChange={set('economy')} />
      <ChipPick label="Тип" options={Object.entries(MOVE_KINDS).map(([k, v]) => ({ value: k, label: v }))} value={f.kind} onChange={set('kind')} />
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
      <label className="f">{f.side === 'CT' ? 'Их расстановка / что делают за CT' : 'Что делают за T: выход, тайминги, утилита'}
        <textarea value={f.what || ''} onChange={set('what')} placeholder={f.side === 'CT' ? '2 на A, 1 мид с AWP, 2 на B; на 1:30 ротация с B…' : '1:40 смок CT и стейрс, 1:35 флешки над A, заходят 4 через рамп…'} />
      </label>
      <label className="f" style={{ borderLeft: '3px solid var(--ct)', paddingLeft: 10 }}>{f.side === 'CT' ? '⚔ Наш ответ: как ломать (мы за T)' : '🛡 Наш ответ: как дефать (мы за CT)'}
        <textarea value={f.counter || ''} onChange={set('counter')} placeholder={f.side === 'CT' ? 'Идём на B — там двое; дефолт с поздним выходом…' : 'Стакаем B 3 игрока, молик на выход апсов на 1:40…'} />
      </label>
      <div className="grid2">
        <Uploader label="Скрин / схема на радаре" value={f.image} onChange={set('image')} map="opp" base={base} />
        <Uploader label="Видео (MP4 или ссылка на момент)" value={f.video} onChange={set('video')} map="opp" base={base} accept="video/mp4,video/webm,video/quicktime" allowLink />
      </div>
    </Modal>
  );
}
