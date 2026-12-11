import Link from 'next/link';
import { db, requireTeam } from '@/lib/db';
import { MAPS } from '@/lib/constants';
import TopBar from '@/components/TopBar';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const who = await requireTeam();
  const [l, s] = await Promise.all([
    db().from('lineups').select('map'),
    db().from('strats').select('map'),
  ]);
  const count = (rows, id) => (rows || []).filter((r) => r.map === id).length;
  const dbErr = l.error || s.error;

  return (
    <>
      <TopBar nick={who?.nick} />
      <main className="wrap" style={{ padding: '32px 0 60px' }}>
        <div style={{ display: 'flex', alignItems: 'end', gap: 12, flexWrap: 'wrap' }}>
          <h1 style={{ flex: 1 }}>Карты</h1>
          <Link href="/opponents" className="btn">Соперники →</Link>
        </div>
        <p className="muted" style={{ margin: '8px 0 24px' }}>
          Выбери карту: раскидки гранат со скринами и видео, стратки за T и CT.
        </p>
        {dbErr && <p className="err">База не отвечает: {dbErr.message}</p>}
        <div className="maps">
          {MAPS.map((m) => (
            <Link key={m.id} href={`/map/${m.id}`} className="mapcard" style={{ '--c': m.color, '--img': `url(/maps/${m.id}.webp)` }}>
              <img className="mapic" src={`/maps/${m.id}-icon.png`} alt="" />
              <span className="mapname">{m.name}</span>
              <span className="mapstats">
                <b>{count(l.data, m.id)}</b> раскидок · <b>{count(s.data, m.id)}</b> страт
              </span>
            </Link>
          ))}
        </div>
      </main>
      <style>{`
        .maps{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
        .mapcard{position:relative;aspect-ratio:16/10;border-radius:14px;padding:16px;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;
          background:linear-gradient(180deg,rgba(10,12,16,.05) 30%,rgba(10,12,16,.92) 100%),var(--img) center/cover,#151a22;border:1px solid var(--line);overflow:hidden;transition:transform .15s,border-color .15s}
        .mapcard:hover{transform:translateY(-2px);border-color:var(--c)}
        .mapic{position:absolute;top:12px;left:12px;width:40px;height:40px;object-fit:contain;filter:drop-shadow(0 2px 6px rgba(0,0,0,.6))}
        .mapname{font-family:var(--f-head);font-weight:700;font-size:32px;position:relative;text-shadow:0 2px 10px rgba(0,0,0,.7)}
        .mapstats{color:#c3cbd6;font-size:14px;position:relative}
      `}</style>
    </>
  );
}
