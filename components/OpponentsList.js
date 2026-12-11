'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import OpponentForm from './OpponentForm';
import { MAPS } from '@/lib/constants';

export default function OpponentsList({ opponents, counts, error }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const ql = q.trim().toLowerCase();
  const shown = opponents.filter((o) => !ql || [o.name, o.tag, ...(o.players || []).map((p) => p.nick)].join(' ').toLowerCase().includes(ql));

  return (
    <main className="wrap" style={{ padding: '32px 0 60px' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap', marginBottom: 20 }}>
        <div style={{ flex: 1 }}>
          <h1>Соперники</h1>
          <p className="muted" style={{ margin: '6px 0 0' }}>Состав, роли и что они делают на каждой карте — и как это контрить.</p>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Команда или ник" style={{ maxWidth: 240 }} />
        <button className="btn pri" onClick={() => setAdding(true)}>+ Соперник</button>
      </div>
      {error && <p className="err">Ошибка базы: {error}</p>}
      {shown.length === 0 ? (
        <div className="empty">{opponents.length ? 'Никого не нашлось.' : 'Соперников пока нет — добавь команду, с которой скоро играете.'}</div>
      ) : (
        <div className="ogrid">
          {shown.map((o) => (
            <Link key={o.id} href={`/opponents/${o.id}`} className="card ocard">
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <h3>{o.name}</h3>{o.tag && <span className="tag">{o.tag}</span>}
              </div>
              <div className="muted small">{(o.players || []).map((p) => p.nick).join(' · ') || 'состав не указан'}</div>
              {o.profile?.next_match?.date && (
                <div className="small"><span className="muted">Матч:</span> <b>{o.profile.next_match.date.split('-').reverse().join('.')}</b>
                  {o.profile.next_match.format ? ` · ${o.profile.next_match.format.toUpperCase()}` : ''}</div>
              )}
              {(() => {
                const pool = o.profile?.map_pool || {};
                const pb = MAPS.filter((m) => pool[m.id]?.status === 'permaban').map((m) => m.name);
                const pk = MAPS.filter((m) => ['pick', 'comfort'].includes(pool[m.id]?.status)).map((m) => m.name);
                return (pb.length || pk.length) ? (
                  <div className="small">{pb.length > 0 && <><span style={{ color: '#ff5a5a' }}>бан:</span> {pb.join(', ')} </>}
                    {pk.length > 0 && <><span style={{ color: '#7fcf6a' }}>пик:</span> {pk.join(', ')}</>}</div>
                ) : null;
              })()}
              <div className="small"><b>{counts[o.id] || 0}</b> <span className="muted">мувов</span> · <b>{(o.profile?.matches || []).length}</b> <span className="muted">матчей</span></div>
            </Link>
          ))}
        </div>
      )}
      {adding && <OpponentForm onClose={() => setAdding(false)} onSaved={(o) => { setAdding(false); router.push(`/opponents/${o.id}`); }} />}
      <style>{`.ogrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
        .ocard{padding:18px;display:grid;gap:8px;transition:border-color .15s}.ocard:hover{border-color:var(--t)}`}</style>
    </main>
  );
}
