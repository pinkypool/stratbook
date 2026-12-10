'use client';
import { mediaUrl, videoKind, youtubeEmbed } from '@/lib/upload';

export function Shot({ base, path, label, note }) {
  const src = mediaUrl(base, path);
  return (
    <figure className="shot">
      {src ? (
        <a href={src} target="_blank" rel="noreferrer"><img src={src} alt={label} loading="lazy" /></a>
      ) : (
        <div className="shot-empty">нет скрина</div>
      )}
      <figcaption>{label}{note && <span className="shot-note">{note}</span>}</figcaption>
      <style>{`
        .shot{margin:0;display:grid;gap:6px}
        .shot img,.shot-empty{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;background:#0b0e12;border:1px solid var(--line);display:block}
        .shot-empty{display:grid;place-items:center;color:var(--mute);font-size:13px}
        .shot figcaption{font-size:13px;color:var(--mute);display:grid;gap:2px}
        .shot-note{color:var(--ink);font-size:14px}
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
