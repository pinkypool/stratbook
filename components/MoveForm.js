'use client';
import { useState } from 'react';
import Modal from './Modal';
import Uploader from './Uploader';
import ChipPick from './ChipPick';
import { MAPS, SIDE_OPTS, OPP_ROUNDS } from '@/lib/constants';

// Их раунд или мув: выбрал тип раунда (или своё название) → заметка → наш ответ
export default function MoveForm({ opp, base, initial, defaults, onClose, onSaved }) {
  const [f, setF] = useState(() => {
    const x = { opponent_id: opp.id, map: 'any', side: 'T', kind: 'default', economy: 'pistol', title: '', what: '', counter: '',
      when_text: '', players: [], video: null, image: null, ...(defaults || {}), ...(initial || {}) };
    if (!OPP_ROUNDS[x.economy]) x.economy = 'custom';
    // для базовых раундов название = название раунда; показываем пустым, чтобы не мешало
    if (x.economy !== 'custom' && x.title === OPP_ROUNDS[x.economy].label) x.title = '';
    return x;
  });
  const [media, setMedia] = useState(!!(initial?.image || initial?.video));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v?.target ? v.target.value : v }));
  const custom = f.economy === 'custom';
  const ct = f.side === 'CT';

  async function save() {
    setBusy(true); setErr('');
    const title = f.title.trim() || (custom ? 'Мув' : OPP_ROUNDS[f.economy].label);
    const r = await fetch(initial?.id ? `/api/moves/${initial.id}` : '/api/moves', {
      method: initial?.id ? 'PUT' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...f, title }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || 'Не сохранилось');
    onSaved(j);
  }

  return (
    <Modal
      title={initial?.id ? 'Их раунд / мув' : `Новый раунд · ${opp.name}`}
      onClose={onClose}
      footer={<>
        {err && <span className="err" style={{ marginRight: 'auto', alignSelf: 'center' }}>{err}</span>}
        <button className="btn ghost" onClick={onClose}>Отмена</button>
        <button className="btn pri" onClick={save} disabled={busy || (custom && !f.title.trim())}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
      </>}
    >
      <ChipPick label="Раунд" options={Object.entries(OPP_ROUNDS).map(([k, v]) => ({ value: k, label: k === 'custom' ? '✏️ Своё название' : v.label, color: v.color }))}
        value={f.economy} onChange={set('economy')} />
      <label className="f">{custom ? 'Название раунда или мува' : 'Название (необязательно)'}
        <input value={f.title} onChange={set('title')} autoFocus={custom}
          placeholder={custom ? 'например: 2-й раунд после выигранной пистолетки / раш B с Deagle' : `по умолчанию «${OPP_ROUNDS[f.economy]?.label}»`} />
      </label>
      <ChipPick label="Они играют за" options={SIDE_OPTS} value={ct ? 'CT' : 'T'} onChange={set('side')} />
      <ChipPick label="Карта" options={[{ value: 'any', label: 'Любая' }, ...MAPS.map((m) => ({ value: m.id, label: m.name, color: m.color }))]} value={f.map} onChange={set('map')} />
      <label className="f">Заметка: что они делают
        <textarea value={f.what || ''} onChange={set('what')} style={{ minHeight: 120 }}
          placeholder={ct ? 'Стоят 2-1-2, AWP на миде, на пистолетке один пушит…' : 'Идут 5 на B через апсы, флешка над, Deagle у энтри…'} />
      </label>
      <label className="f" style={{ borderLeft: `3px solid var(--${ct ? 't' : 'ct'})`, paddingLeft: 10 }}>
        {ct ? '⚔ Наш ответ: как ломать (мы за T)' : '🛡 Наш ответ: как дефать (мы за CT)'}
        <textarea value={f.counter || ''} onChange={set('counter')} style={{ minHeight: 100 }}
          placeholder={ct ? 'Идём на B — там двое, флешки через…' : 'Стакаем B 3 игрока, молик на выход апсов…'} />
      </label>
      {!media ? (
        <button type="button" className="btn ghost" style={{ justifySelf: 'start' }} onClick={() => setMedia(true)}>+ Скрин или видео</button>
      ) : (
        <div className="grid2">
          <Uploader label="Скрин / схема" value={f.image} onChange={set('image')} map="opp" base={base} />
          <Uploader label="Видео (MP4 или ссылка)" value={f.video} onChange={set('video')} map="opp" base={base} accept="video/mp4,video/webm,video/quicktime" allowLink />
        </div>
      )}
    </Modal>
  );
}
