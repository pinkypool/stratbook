'use client';
import { useState } from 'react';
import Modal from './Modal';
import Uploader from './Uploader';
import { NADES, STRAT_KINDS, SIDE_OPTS, ECONOMY, ROSTER } from '@/lib/constants';
import ChipPick from './ChipPick';
import { TimelineEditor } from './Timeline';
import RadarEditor from './RadarEditor';
import { RadarStatic } from './RadarView';

export default function StratForm({ map, base, lineups, nicks = [], initial, onClose, onSaved }) {
  const [f, setF] = useState(() => ({
    map: map.id, side: 'T', kind: 'execute', economy: 'buy', name: '', plan: '', roles: '', lineup_ids: [], video: null, image: null, timeline: [], radar: {},
    ...(initial || {}),
  }));
  const [q, setQ] = useState('');
  const [radarOpen, setRadarOpen] = useState(false);
  const hasRadar = Object.keys(f.radar?.players || {}).length > 0 || (f.radar?.nades || []).length > 0;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v?.target ? v.target.value : v }));
  const toggle = (id) => setF((p) => ({
    ...p, lineup_ids: p.lineup_ids.includes(id) ? p.lineup_ids.filter((x) => x !== id) : [...p.lineup_ids, id],
  }));
  const pick = lineups.filter((l) => (l.side === f.side || l.side === 'ANY') && (!q || l.title.toLowerCase().includes(q.toLowerCase())));

  async function save() {
    setBusy(true); setErr('');
    const r = await fetch(initial?.id ? `/api/strats/${initial.id}` : '/api/strats', {
      method: initial?.id ? 'PUT' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ...f,
        // гранаты из таймлайна тоже попадают в список гранат страты
        lineup_ids: [...new Set([...(f.lineup_ids || []), ...(f.timeline || []).map((x) => x.lineup_id).filter(Boolean)])],
      }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || 'Не сохранилось');
    onSaved(j);
  }

  return (
    <Modal
      title={initial?.id ? 'Редактировать страту' : `Новая страта · ${map.name}`}
      onClose={onClose}
      footer={<>
        {err && <span className="err" style={{ marginRight: 'auto', alignSelf: 'center' }}>{err}</span>}
        <button className="btn ghost" onClick={onClose}>Отмена</button>
        <button className="btn pri" onClick={save} disabled={busy || !f.name.trim()}>{busy ? 'Сохраняю…' : 'Сохранить'}</button>
      </>}
    >
      <label className="f">Название<input value={f.name} onChange={set('name')} placeholder="Сплит B через мид" autoFocus /></label>
      <ChipPick label="Сторона" options={SIDE_OPTS} value={f.side} onChange={set('side')} />
      <ChipPick label="Раунд" options={Object.entries(ECONOMY).map(([k, v]) => ({ value: k, label: v.label, color: v.color }))} value={f.economy || 'buy'} onChange={set('economy')} />
      <ChipPick label="Тип" options={Object.entries(STRAT_KINDS).map(([k, v]) => ({ value: k, label: v }))} value={f.kind} onChange={set('kind')} />
      <div className="rad-row">
        {hasRadar && <div className="rad-prev" onClick={() => setRadarOpen(true)}><RadarStatic map={map.id} radar={f.radar} /></div>}
        <div style={{ display: 'grid', gap: 6, alignContent: 'center' }}>
          <div className="muted small">Схема на радаре: кто куда идёт и куда летят гранаты — команда увидит анимацию.</div>
          <button type="button" className="btn" style={{ justifySelf: 'start' }} onClick={() => setRadarOpen(true)}>{hasRadar ? 'Изменить схему на радаре' : 'Нарисовать на радаре'}</button>
        </div>
      </div>
      <style>{`.rad-row{display:grid;grid-template-columns:140px minmax(0,1fr);gap:12px;align-items:center}
        .rad-row:not(:has(.rad-prev)){grid-template-columns:minmax(0,1fr)}
        .rad-prev{cursor:pointer;border-radius:8px;overflow:hidden}`}</style>
      {radarOpen && (
        <Modal title={`Схема · ${map.name}`} onClose={() => setRadarOpen(false)}
          footer={<button className="btn pri" onClick={() => setRadarOpen(false)}>Готово</button>}>
          <RadarEditor map={map.id} value={f.radar} onChange={(v) => setF((p) => ({ ...p, radar: v }))}
            people={[...new Set([...ROSTER, ...nicks.filter((n) => n !== 'гость')])]} />
        </Modal>
      )}
      <TimelineEditor
        value={f.timeline}
        onChange={(v) => setF((p) => ({ ...p, timeline: v }))}
        nicks={nicks}
        lineups={lineups.filter((l) => l.side === f.side || l.side === 'ANY')}
      />
      <label className="f">План / заметки
        <textarea value={f.plan || ''} onChange={set('plan')} style={{ minHeight: 90 }}
          placeholder={'Общая идея, что делать если…'} />
      </label>
      <label className="f">Роли (кто что делает)
        <textarea value={f.roles || ''} onChange={set('roles')} placeholder={'Энтри — …\nСаппорт — кидает смок CT, флешка над…\nАВП — …'} />
      </label>
      <div className="up-l muted small">Гранаты для этой страты ({f.lineup_ids.length} выбрано)</div>
      {lineups.length === 0 ? (
        <p className="muted small" style={{ margin: 0 }}>Сначала добавь раскидки на этой карте — потом их можно будет привязать.</p>
      ) : (
        <>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск раскидки" />
          <div className="chips" style={{ maxHeight: 180, overflowY: 'auto' }}>
            {pick.map((l) => (
              <button type="button" key={l.id} className={`chip${f.lineup_ids.includes(l.id) ? ' on' : ''}`} onClick={() => toggle(l.id)}>
                {NADES[l.nade]?.label} · {l.title}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="grid2">
        <Uploader label="Схема / скрин радара" value={f.image} onChange={set('image')} map={map.id} base={base} />
        <Uploader label="Видео (MP4 или ссылка)" value={f.video} onChange={set('video')} map={map.id} base={base} accept="video/mp4,video/webm,video/quicktime" allowLink />
      </div>
    </Modal>
  );
}
