import { requireTeam } from '@/lib/db';
import TopBar from '@/components/TopBar';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Состав — DNK' };

const PLAYERS = [
  { id: 'pinky', nick: 'pinky', photo: '/team/pinky.webp' },
  { id: 'coolez', nick: 'CoolezW', photo: '/team/coolez.webp' },
  { id: 't1er0', nick: 't1er0_s', photo: '/team/t1er0.webp' },
  { id: 'jtski', nick: 'jtski557', photo: '/team/jtski.webp' },
  { id: 'syr1n', nick: 'syr1n', photo: '/team/syr1n.webp' },
];

export default async function Team() {
  const who = await requireTeam();
  return (
    <>
      <TopBar nick={who?.nick} />
      <main className="team">
        <section className="t-hero">
          <img src="/logo.png" alt="DNK Game Hub" className="t-logo" />
          <p>Counter-Strike 2 · Караганда</p>
        </section>
        <section className="wrap t-grid">
          {PLAYERS.map((p, i) => (
            <article key={p.id} className="t-card" style={{ '--d': `${i * 70}ms` }}>
              <div className="t-ph">
                {p.photo ? <img src={p.photo} alt={p.nick} loading="lazy" /> : <div className="t-none">фото скоро</div>}
              </div>
              <div className="t-name"><span>{p.nick}</span></div>
            </article>
          ))}
        </section>
      </main>
      <style>{`
        .team{padding-bottom:70px}
        .t-hero{display:grid;justify-items:center;gap:6px;padding:clamp(28px,5vw,56px) 16px clamp(18px,3vw,30px);
          background:radial-gradient(ellipse at 50% 0%,rgba(255,138,31,.14),transparent 60%)}
        .t-logo{width:min(320px,70vw);height:auto}
        .t-hero p{margin:0;color:var(--mute);font-weight:600;letter-spacing:.02em}
        .t-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px}
        .t-card{border-radius:14px;overflow:hidden;background:#151a22;border:1px solid var(--line);
          animation:tin .5s ease both;animation-delay:var(--d);transition:transform .2s,border-color .2s}
        .t-card:hover{transform:translateY(-4px);border-color:var(--t)}
        .t-card:hover .t-ph{background:radial-gradient(ellipse at 50% 38%,#3a2a1c 0%,#1b1712 62%,#10141a 100%)}
        .t-ph{aspect-ratio:3/4;overflow:hidden;background:radial-gradient(ellipse at 50% 38%,#2a323e 0%,#161b23 62%,#10141a 100%)}
        .t-ph img{width:100%;height:100%;object-fit:cover;object-position:top;display:block;transition:transform .3s;filter:drop-shadow(0 10px 18px rgba(0,0,0,.55))}
        .t-card:hover .t-ph img{transform:scale(1.04)}
        .t-none{height:100%;display:grid;place-items:center;color:#8a93a0;font-weight:700}
        .t-name{padding:12px 14px;background:#0b0e12;border-top:3px solid var(--t)}
        .t-name span{font:700 24px var(--f-head);letter-spacing:.02em}
        @keyframes tin{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
      `}</style>
    </>
  );
}
