'use client';
import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ROSTER } from '@/lib/constants';

function LoginForm() {
  const sp = useSearchParams();
  const [code, setCode] = useState('');
  const [nick, setNick] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch('/api/login', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code, nick }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || 'Ошибка входа');
    const next = sp.get('next');
    window.location.href = (next && next.startsWith('/') && !next.startsWith('//') ? next : '/') + window.location.hash;
  }

  return (
    <form onSubmit={submit} className="card" style={{ padding: 24, display: 'grid', gap: 14, width: 'min(420px,100%)' }}>
      <img src="/logo.png" alt="DNK Game Hub" style={{ width: 'min(260px, 80%)', height: 'auto', justifySelf: 'center', margin: '6px 0 4px' }} />
      <p className="muted" style={{ margin: 0, textAlign: 'center' }}>DNK Stratbook — выбери ник и введи код команды.</p>
      <label className="f">Ник
        <select value={nick} onChange={(e) => setNick(e.target.value)} required>
          <option value="" disabled>— выбери себя —</option>
          {ROSTER.map((n) => <option key={n} value={n}>{n}</option>)}
          <option value="гость">гость / тренер</option>
        </select>
      </label>
      <label className="f">Код команды
        <input type="password" value={code} onChange={(e) => setCode(e.target.value)} required autoComplete="current-password" />
      </label>
      {err && <div className="err">{err}</div>}
      <button className="btn pri" disabled={busy}>{busy ? 'Проверяю…' : 'Войти'}</button>
    </form>
  );
}

export default function Login() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <Suspense fallback={null}><LoginForm /></Suspense>
    </main>
  );
}
