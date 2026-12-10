import { db, requireTeam } from '@/lib/db';
import TopBar from '@/components/TopBar';
import OpponentsList from '@/components/OpponentsList';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Соперники — DNK' };

export default async function Opponents() {
  const who = await requireTeam();
  const [o, m] = await Promise.all([
    db().from('opponents').select('*').order('updated_at', { ascending: false }),
    db().from('opp_moves').select('opponent_id'),
  ]);
  const counts = {};
  (m.data || []).forEach((r) => { counts[r.opponent_id] = (counts[r.opponent_id] || 0) + 1; });
  return (
    <>
      <TopBar nick={who?.nick} />
      <OpponentsList opponents={o.data || []} counts={counts} error={(o.error || m.error)?.message || null} />
    </>
  );
}
