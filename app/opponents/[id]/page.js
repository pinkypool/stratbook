import { notFound } from 'next/navigation';
import { db, requireTeam } from '@/lib/db';
import TopBar from '@/components/TopBar';
import OpponentView from '@/components/OpponentView';

export const dynamic = 'force-dynamic';

export default async function OpponentPage({ params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const who = await requireTeam();
  const [o, m] = await Promise.all([
    db().from('opponents').select('*').eq('id', id).maybeSingle(),
    db().from('opp_moves').select('*').eq('opponent_id', id).order('created_at', { ascending: false }),
  ]);
  if (!o.data) notFound();
  return (
    <>
      <TopBar nick={who?.nick}>
        <span className="muted">/</span>
        <b style={{ fontFamily: 'var(--f-head)', fontSize: 20 }}>{o.data.name}</b>
      </TopBar>
      <OpponentView
        opp={o.data}
        moves={m.data || []}
        error={m.error?.message || null}
        mediaBase={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`}
      />
    </>
  );
}
