'use client';
import { useState } from 'react';
import { mediaUrl, videoKind, youtubeEmbed } from '@/lib/upload';

export function Shot({ base, path, label, note }) {
  const src = mediaUrl(base, path);
  const [big, setBig] = useState(false);
  return (
    <figure className="shot">
      {src ? (
        <button type="button" className="shot-btn" onClick={() => setBig(true)} aria-label={`Открыть: ${label}`}>
          <img src={src} alt={label} loading="lazy" />
        </button>
      ) : (
        <div className="shot-empty">нет скрина</div>
      )}
      <figcaption>{label}{note && <span className="shot-note">{note}</span>}</figcaption>
      {big && (
        <div className="lb" role="dialog" aria-label={label} tabIndex={-1}
          onClick={() => setBig(false)}
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setBig(false); } }}
          ref={(el) => el?.focus()}>
          <img src={src} alt={label} />
          <div className="lb-cap">{label}{note ? ` — ${note}` : ''} <span className="muted">· нажми, чтобы закрыть</span></div>
        </div>
      )}
      <style>{`
        .shot{margin:0;display:grid;gap:6px;align-content:start}
        .shot-btn{all:unset;cursor:zoom-in;display:block;border-radius:10px}
        .shot-btn:focus-visible{outline:2px solid var(--ct);outline-offset:2px}
        .shot img,.shot-empty{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;background:#0b0e12;border:1px solid var(--line);display:block}
        .shot-empty{display:grid;place-items:center;color:var(--mute);font-size:13px}
        .shot figcaption{font-size:13px;color:var(--mute);display:grid;gap:2px}
        .shot-note{color:var(--ink);font-size:14px}
        .lb{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.92);display:grid;place-items:center;padding:12px;cursor:zoom-out;outline:none}
        .lb img{max-width:100%;max-height:calc(100vh - 70px);object-fit:contain;border-radius:8px}
        .lb-cap{color:#e8ecf1;font-size:15px;text-align:center}
      `}</style>
    </figure>
  );
}

export function Video({ base, path }) {
  const kind = videoKind(path);
  if (!kind) return null;
  const src = mediaUrl(base, path);
  const box = { width: '100%', aspectRatio: '16/9', borderRadius: 12, border: '1px solid var(--line)', background: '#000' };
  if (kind === 'file') return <video src={src} controls playsInline preload="metadata" style={box} />;
  if (kind === 'youtube') {
    const e = youtubeEmbed(src);
    if (e) return <iframe src={e} style={box} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen title="Видео" />;
  }
  return (
    <a className="btn" href={src} target="_blank" rel="noreferrer">▶ Открыть видео ({new URL(src).hostname})</a>
  );
}

// Просто ссылка на видео — без встроенного плеера (для гранат внутри страты)
export function VideoLink({ base, path }) {
  if (!path) return null;
  const src = mediaUrl(base, path);
  let host = 'видео';
  try { host = /^https?:/.test(path) ? new URL(src).hostname.replace(/^www\./, '') : 'видео'; } catch {}
  return <a className="btn ghost small" href={src} target="_blank" rel="noreferrer" style={{ justifySelf: 'start' }}>▶ Видео гранаты ({host})</a>;
}
