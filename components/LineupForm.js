'use client';
import { useEffect, useState } from 'react';
import Modal from './Modal';
import Uploader from './Uploader';
import { SIDE_OPTS, NADE_OPTS, THROW_BUTTONS, THROW_MOVES, splitThrow, joinThrow } from '@/lib/constants';
import ChipPick from './ChipPick';
import { uploadFile } from '@/lib/upload';

const blank = (map) => ({
  map, side: 'T', nade: 'smoke', title: '', from_spot: '', to_spot: '', throw_type: 'ЛКМ · Стоя',
  description: '', pos_img: null, aim_img: null, result_img: null, pos_note: '', aim_note: '', result_note: '', video: null, tags: [],
});

export default function LineupForm({ map, base, initial, onClose, onSaved }) {
  const [f, setF] = useState(() => ({ ...blank(map.id), ...(initial || {}) }));
  const [tags, setTags] = useState((initial?.tags || []).join(', '));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v?.target ? v.target.value : v }));

  // Ctrl+V в любом месте формы — скрин встаёт в первый пустой слот
  useEffect(() => {
    async function onPaste(e) {
      if (e.defaultPrevented) return;
      const file = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
      if (!file) return;
      e.preventDefault();
      const slot = ['pos_img', 'aim_img', 'result_img'].find((k) => !f[k]);
      if (!slot) return setErr('Все три слота заняты — убери один скрин');
      try { setErr('Загружаю скрин…'); const p = await uploadFile(file, map.id); setF((x) => ({ ...x, [slot]: p })); setErr(''); }
      catch (er) { setErr(er.message); }
    }
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [f, map.id]);

  async function save() {
    setBusy(true); setErr('');
    const body = { ...f, tags: tags.split(',').map((t) => t.trim()).filter(Boolean) };
    const r = await fetch(initial?.id ? `/api/lineups/${initial.id}` : '/api/lineups', {
      method: initial?.id ? 'PUT' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || 'Не сохранилось');
    onSaved(j);
  }

  return (
    <Modal
      title={initial?.id ? 'Редактировать раскидку' : `Новая раскидка · ${map.name}`}
      onClose={onClose}
      footer={<>
        {err && <span className="err" style={{ marginRight: 'auto', alignSelf: 'center' }}>{err}</span>}
        <button className="btn ghost" onClick={onClose}>Отмена</button>
        <button className="btn pri" onClick={save} disabled={busy || !f.title.trim()}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
      </>}
    >
      <label className="f">Название
        <input value={f.title} onChange={set('title')} placeholder="Смок окна с T-спавна" autoFocus />
      </label>
      <ChipPick label="Граната" options={NADE_OPTS()} value={f.nade} onChange={set('nade')} />
      <ChipPick label="Сторона" options={[...SIDE_OPTS, { value: 'ANY', label: 'Обе', color: '#c9ced6' }]} value={f.side} onChange={set('side')} />
      <ThrowPicker value={f.throw_type} onChange={set('throw_type')} />
      <p className="muted small" style={{ margin: 0 }}>Скрины: жми Ctrl+V где угодно в форме — встанет в первый пустой слот.</p>
      <div className="grid3">
        <div className="shotcol">
          <Uploader label="1. Где встать" value={f.pos_img} onChange={set('pos_img')} map={map.id} base={base} />
          <input value={f.pos_note || ''} onChange={set('pos_note')} placeholder="в угол у ящика, ноги к стене" aria-label="Комментарий к позиции" />
        </div>
        <div className="shotcol">
          <Uploader label="2. Куда целиться" value={f.aim_img} onChange={set('aim_img')} map={map.id} base={base} />
          <input value={f.aim_note || ''} onChange={set('aim_note')} placeholder="прицел в верх антенны" aria-label="Комментарий к прицелу" />
        </div>
        <div className="shotcol">
          <Uploader label="3. Результат" value={f.result_img} onChange={set('result_img')} map={map.id} base={base} />
          <input value={f.result_note || ''} onChange={set('result_note')} placeholder="закрывает окно полностью" aria-label="Комментарий к результату" />
        </div>
      </div>
      <Uploader label="Видео (MP4 до 50 МБ или ссылка)" value={f.video} onChange={set('video')} map={map.id} base={base} accept="video/mp4,video/webm,video/quicktime" allowLink />
      <label className="f">Общий комментарий / тайминги
        <textarea value={f.description || ''} onChange={set('description')} placeholder="Кидать на 1:50, сразу после флешки от второго…" />
      </label>
      <style>{`.shotcol{display:grid;gap:6px;align-content:start}`}</style>
      <label className="f">Теги через запятую
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="выход на A, one-way, обязательная" />
      </label>
    </Modal>
  );
}

function ThrowPicker({ value, onChange }) {
  const { btn, move } = splitThrow(value);
  const pick = (b, m) => onChange(joinThrow(b, m));
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div className="muted small">Бросок</div>
      <div className="chips">
        {THROW_BUTTONS.map((b) => (
          <button type="button" key={b} className={`chip${btn === b ? ' on' : ''}`} onClick={() => pick(b, move)}>{b}</button>
        ))}
      </div>
      <div className="chips">
        {THROW_MOVES.map((m) => (
          <button type="button" key={m} className={`chip${move === m ? ' on' : ''}`} onClick={() => pick(btn, m)}>{m}</button>
        ))}
      </div>
      <input
        value={move && !THROW_MOVES.includes(move) ? move : ''}
        onChange={(e) => pick(btn, e.target.value || null)}
        placeholder="…или своё: например, «A + jumpthrow, отпустить на верхней точке»"
      />
    </div>
  );
}
