import { notFound } from 'next/navigation';
import { db, requireTeam } from '@/lib/db';
import { mapById } from '@/lib/constants';
import TopBar from '@/components/TopBar';
import MapView from '@/components/MapView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { map } = await params;
  const m = mapById(map);
  return { title: m ? `${m.name} — DNK Stratbook` : 'DNK Stratbook' };
}

export default async function MapPage({ params }) {
  const { map } = await params;
  const m = mapById(map);
  if (!m) notFound();
  const who = await requireTeam();
  const [l, s] = await Promise.all([
    db().from('lineups').select('*').eq('map', map).order('created_at', { ascending: false }),
    db().from('strats').select('*').eq('map', map).order('created_at', { ascending: false }),
  ]);
  return (
    <>
      <TopBar nick={who?.nick}>
        <span className="muted">/</span>
        <b style={{ fontFamily: 'var(--f-head)', fontSize: 20 }}>{m.name}</b>
      </TopBar>
      <MapView
        map={m}
        lineups={l.data || []}
        strats={s.data || []}
        error={(l.error || s.error)?.message || null}
        mediaBase={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`}
      />
    </>
  );
}
