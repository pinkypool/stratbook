'use client';
import { createClient } from '@supabase/supabase-js';

let client;
function sb() {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

// Скрины ужимаем в WebP до 1920px, чтобы экономить место (1 ГБ на бесплатном плане)
async function shrink(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || typeof createImageBitmap !== 'function') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1920 / bmp.width);
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((res) => c.toBlob(res, 'image/webp', 0.86));
    return blob && blob.size < file.size ? new File([blob], 'shot.webp', { type: 'image/webp' }) : file;
  } catch {
    return file;
  }
}

export async function uploadFile(rawFile, map) {
  const file = await shrink(rawFile);
  if (file.size > 50 * 1024 * 1024) throw new Error('Файл больше 50 МБ — залей видео на YouTube/Medal и вставь ссылку');
  const r = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ contentType: file.type, map }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Не удалось начать загрузку');
  const { error } = await sb().storage.from('media').uploadToSignedUrl(j.path, j.token, file, {
    contentType: file.type,
  });
  if (error) throw new Error(error.message);
  return j.path;
}

export function mediaUrl(base, path) {
  if (!path) return null;
  return /^https?:\/\//.test(path) ? path : base + path;
}

export function videoKind(path) {
  if (!path) return null;
  if (!/^https?:\/\//.test(path)) return 'file';
  if (/\.(mp4|webm|mov)(\?|$)/i.test(path)) return 'file';
  if (/youtu\.?be/.test(path)) return 'youtube';
  return 'link';
}

export function youtubeEmbed(url) {
  try {
    const u = new URL(url);
    let id = u.hostname.includes('youtu.be') ? u.pathname.slice(1) : u.searchParams.get('v');
    if (!id && u.pathname.startsWith('/shorts/')) id = u.pathname.split('/')[2];
    if (!id && u.pathname.startsWith('/embed/')) id = u.pathname.split('/')[2];
    if (!id || !/^[\w-]{6,20}$/.test(id)) return null;
    const t = parseInt(u.searchParams.get('t') || '0', 10);
    return `https://www.youtube-nocookie.com/embed/${id}${t ? `?start=${t}` : ''}`;
  } catch {
    return null;
  }
}
