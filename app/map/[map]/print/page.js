import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { mapById } from '@/lib/constants';
import PrintBook from '@/components/PrintBook';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { map } = await params;
  return { title: `${mapById(map)?.name || map} — стратбук DNK (печать)` };
}

export default async function PrintPage({ params }) {
  const { map } = await params;
  const m = mapById(map);
  if (!m) notFound();
  const [l, s] = await Promise.all([
    db().from('lineups').select('*').eq('map', map).order('side').order('nade').order('created_at'),
    db().from('strats').select('*').eq('map', map).order('side').order('created_at'),
  ]);
  return (
    <PrintBook
      map={m}
      lineups={l.data || []}
      strats={s.data || []}
      mediaBase={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`}
    />
  );
}
