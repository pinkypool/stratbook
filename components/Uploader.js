'use client';
import { useRef, useState } from 'react';
import { uploadFile, mediaUrl } from '@/lib/upload';

// Слот под скрин/видео: клик, перетаскивание или Ctrl+V
export default function Uploader({ label, value, onChange, map, base, accept = 'image/*', allowLink = false }) {
  const inp = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [over, setOver] = useState(false);

  async function take(file) {
    if (!file) return;
    setBusy(true); setErr('');
    try { onChange(await uploadFile(file, map)); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  const src = mediaUrl(base, value);
  const isVideo = accept.startsWith('video');
  const isLink = value && /^https?:\/\//.test(value);

  return (
    <div className="up">
      <div className="up-l">{label}</div>
      <div
        className={`up-z${over ? ' over' : ''}`}
        tabIndex={0}
        role="button"
        aria-label={`${label}: выбрать файл или вставить Ctrl+V`}
        onClick={() => !busy && inp.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), inp.current?.click())}
        onPaste={(e) => {
          const f = [...(e.clipboardData?.files || [])][0];
          if (f) { e.preventDefault(); e.stopPropagation(); take(f); }
        }}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
      >
        {busy ? <span>Загружаю…</span>
          : src && !isVideo ? <img src={src} alt="" />
          : src && isVideo && !isLink ? <video src={src} muted preload="metadata" />
          : src && isLink ? <span className="small">ссылка: {value}</span>
          : <span>Кликни, перетащи или <b>Ctrl+V</b></span>}
      </div>
      <input ref={inp} type="file" accept={accept} hidden onChange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />
      {allowLink && (
        <input
          placeholder="…или ссылка (YouTube, Medal, Allstar)"
          value={isLink ? value : ''}
          onChange={(e) => onChange(e.target.value.trim() || null)}
        />
      )}
      {value && <button type="button" className="btn ghost small danger" onClick={() => onChange(null)}>Убрать</button>}
      {err && <div className="err">{err}</div>}
      <style>{`
        .up{display:grid;gap:6px;align-content:start}
        .up-l{font-size:13px;color:var(--mute)}
        .up-z{aspect-ratio:16/9;border:1.5px dashed var(--line);border-radius:10px;display:grid;place-items:center;text-align:center;
          color:var(--mute);font-size:13px;padding:8px;cursor:pointer;overflow:hidden;background:#0f1319;word-break:break-all}
        .up-z.over,.up-z:hover{border-color:var(--t);color:var(--ink)}
        .up-z img,.up-z video{width:calc(100% + 16px);height:calc(100% + 16px);object-fit:cover;margin:-8px}
        .up .btn.small{min-height:32px;font-size:13px;justify-self:start}
      `}</style>
    </div>
  );
}
