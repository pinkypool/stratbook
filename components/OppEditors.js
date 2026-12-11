'use client';
import { useState } from 'react';
import Modal from './Modal';
import ChipPick from './ChipPick';
import { MAPS, POOL_STATUS, STYLE_TAGS } from '@/lib/constants';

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

export function EditOverview({ opp, onClose, onSaved }) {
  const p = opp.profile || {};
  const [f, setF] = useState({
    style: p.style || [], gameplan: p.gameplan || '', strengths: p.strengths || '', weaknesses: p.weaknesses || '',
    pistol_t: p.pistol_t || '', pistol_ct: p.pistol_ct || '', economy: p.economy || '', timeouts: p.timeouts || '',
    next_match: { date: p.next_match?.date || '', event: p.next_match?.event || '', format: p.next_match?.format || 'bo3' },
  });
  const { busy, err, save } = useSave(opp, onSaved);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const setNm = (k) => (e) => setF((x) => ({ ...x, next_match: { ...x.next_match, [k]: e?.target ? e.target.value : e } }));
  return (
    <Modal title="Обзор и план на игру" onClose={onClose} footer={<Foot busy={busy} err={err} onClose={onClose} onSave={() => save({ profile: f })} />}>
      <div className="grid3">
        <label className="f">Следующий матч<input type="date" value={f.next_match.date} onChange={setNm('date')} /></label>
        <label className="f">Турнир<input value={f.next_match.event} onChange={setNm('event')} placeholder="Лига / квалы" /></label>
        <ChipPick label="Формат" options={[{ value: 'bo1', label: 'BO1' }, { value: 'bo3', label: 'BO3' }, { value: 'bo5', label: 'BO5' }]} value={f.next_match.format} onChange={setNm('format')} />
      </div>
      <ChipPick label="Стиль игры (можно несколько)" multi options={STYLE_TAGS.map((t) => ({ value: t, label: t }))} value={f.style} onChange={set('style')} />
      <label className="f">🎯 План на игру — как мы их обыгрываем
        <textarea value={f.gameplan} onChange={set('gameplan')} placeholder={'Пикаем Inferno, баним Mirage\nЗа CT стакаем B в первые раунды…'} />
      </label>
      <div className="grid2">
        <label className="f">Сильные стороны<textarea value={f.strengths} onChange={set('strengths')} placeholder="Сильный AWP, хорошие ретейки B" /></label>
        <label className="f">Слабые места<textarea value={f.weaknesses} onChange={set('weaknesses')} placeholder="Плохо играют против раннего давления на миде" /></label>
      </div>
      <div className="grid2">
        <label className="f">Пистолетка за T<textarea value={f.pistol_t} onChange={set('pistol_t')} placeholder="5 на B через ап, флешка над…" /></label>
        <label className="f">Пистолетка за CT<textarea value={f.pistol_ct} onChange={set('pistol_ct')} placeholder="2-1-2, один пушит апсы…" /></label>
      </div>
      <div className="grid2">
        <label className="f">Экономика (форсы, эко, сейвы)<textarea value={f.economy} onChange={set('economy')} placeholder="После проигранной пистолетки всегда форсят с Deagle" /></label>
        <label className="f">Таймауты / поведение под давлением<textarea value={f.timeouts} onChange={set('timeouts')} placeholder="Берут таймаут после 3 проигранных подряд, потом выход на A" /></label>
      </div>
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
    <Modal title="Пики / баны и вето" onClose={onClose} footer={<Foot busy={busy} err={err} onClose={onClose} onSave={() => save({ profile: { map_pool: pool, veto_notes: veto } })} />}>
      {MAPS.map((m) => (
        <div key={m.id} className="pe-row">
          <div className="pe-map" style={{ '--img': `url(/maps/${m.id}.webp)` }}><b>{m.name}</b></div>
          <div style={{ display: 'grid', gap: 6 }}>
            <ChipPick options={opts} value={pool[m.id].status} onChange={(v) => setPool((x) => ({ ...x, [m.id]: { ...x[m.id], status: v } }))} />
            <input value={pool[m.id].notes} onChange={(e) => setPool((x) => ({ ...x, [m.id]: { ...x[m.id], notes: e.target.value } }))}
              placeholder="заметка: за CT играют 2-1-2, за T любят рамп…" aria-label={`Заметка ${m.name}`} />
          </div>
        </div>
      ))}
      <label className="f">Как обычно проходит вето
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
  const set = (n, k, v) => setPos((x) => ({ ...x, [n]: { ...x[n], [k]: v } }));
  function submit() {
    const pool = { ...(p.map_pool || {}) };
    pool[mapId] = { ...cur, status, notes, positions: pos };
    save({ profile: { map_pool: pool } });
  }
  return (
    <Modal title={`${m?.name}: позиции и статус`} onClose={onClose} footer={<Foot busy={busy} err={err} onClose={onClose} onSave={submit} />}>
      <ChipPick label="Пик / бан" options={Object.entries(POOL_STATUS).map(([k, v]) => ({ value: k, label: v.label, color: v.color }))} value={status} onChange={setStatus} />
      {nicks.length === 0 ? (
        <p className="muted">Сначала добавь игроков соперника («Состав и название»).</p>
      ) : (
        <div className="pos-ed">
          <div className="pos-h"><span>Игрок</span><span className="side-T">Позиция за T</span><span className="side-CT">Позиция за CT</span></div>
          {nicks.map((n) => (
            <div key={n} className="pos-r">
              <b>{n}</b>
              <input value={pos[n]?.t || ''} onChange={(e) => set(n, 't', e.target.value)} placeholder="лёрк B / энтри A" aria-label={`${n} за T`} />
              <input value={pos[n]?.ct || ''} onChange={(e) => set(n, 'ct', e.target.value)} placeholder="якорь A / AWP мид" aria-label={`${n} за CT`} />
            </div>
          ))}
        </div>
      )}
      <label className="f">Заметка по карте<textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="За CT часто меняют расстановку после 3 раундов…" /></label>
      <style>{`.pos-ed{display:grid;gap:6px}.pos-h,.pos-r{display:grid;grid-template-columns:110px minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:center}
        .pos-h span{font-size:13px;font-weight:700}
        @media(max-width:600px){.pos-h{display:none}.pos-r{grid-template-columns:minmax(0,1fr) minmax(0,1fr);padding-bottom:8px;border-bottom:1px solid var(--line)}.pos-r b{grid-column:1/-1}}`}</style>
    </Modal>
  );
}
