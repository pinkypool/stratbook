import { NextResponse } from 'next/server';
import { db, requireTeam, publicUrl } from '@/lib/db';

const OK_TYPES = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
};

// Выдаёт подписанную ссылку: браузер грузит файл прямо в Supabase Storage
export async function POST(req) {
  if (!(await requireTeam())) return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
  const { contentType, map } = await req.json().catch(() => ({}));
  const ext = OK_TYPES[contentType];
  if (!ext) return NextResponse.json({ error: 'Только PNG/JPG/WEBP/GIF или MP4/WEBM/MOV' }, { status: 400 });
  const folder = /^[a-z0-9]{2,20}$/.test(map || '') ? map : 'misc';
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await db().storage.from('media').createSignedUploadUrl(path);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ path, token: data.token, url: publicUrl(path) });
}
