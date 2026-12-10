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
        <img src="/logo.png" alt="DNK Game Hub" style={{ width: 'min(300px, 70vw)', height: 'auto', display: 'block', marginBottom: 22 }} />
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
            <Link key={m.id} href={`/map/${m.id}`} className="mapcard" style={{ '--c': m.color }}>
              <span className="mapname">{m.name}</span>
              <span className="mapstats">
                <b>{count(l.data, m.id)}</b> раскидок · <b>{count(s.data, m.id)}</b> страт
              </span>
            </Link>
          ))}
        </div>
      </main>
      <style>{`
        .maps{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
        .mapcard{position:relative;min-height:150px;border-radius:14px;padding:18px;display:flex;flex-direction:column;justify-content:flex-end;gap:4px;
          background:linear-gradient(160deg,color-mix(in srgb,var(--c) 55%,#0d1015) 0%,#121720 75%);border:1px solid var(--line);overflow:hidden;transition:transform .15s}
        .mapcard::before{content:'';position:absolute;inset:-30% -10% auto auto;width:160px;height:160px;border-radius:50%;border:18px solid color-mix(in srgb,var(--c) 40%,transparent);opacity:.5}
        .mapcard:hover{transform:translateY(-2px);border-color:var(--c)}
        .mapname{font-family:var(--f-head);font-weight:700;font-size:32px;position:relative}
        .mapstats{color:#c3cbd6;font-size:14px;position:relative}
      `}</style>
    </>
  );
}
