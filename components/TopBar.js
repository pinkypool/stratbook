'use client';
import Link from 'next/link';

export default function TopBar({ nick, children }) {
  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login';
  }
  return (
    <header className="top">
      <div className="wrap">
        <Link href="/" className="brand" aria-label="DNK — на главную">
          <img src="/logo.png" alt="DNK Game Hub" style={{ height: 30, width: 'auto', display: 'block' }} />
          <span className="muted" style={{ fontWeight: 600 }}>стратбук</span>
        </Link>
        {children}
        <span className="sp" />
        <Link href="/" className="navl">Карты</Link>
        <Link href="/opponents" className="navl">Соперники</Link>
        <Link href="/team" className="navl">Состав</Link>
        {nick && <span className="muted small">{nick}</span>}
        <button className="btn ghost" onClick={logout}>Выйти</button>
      </div>
      <style>{`.navl{font-weight:600;color:var(--mute);padding:6px 8px;border-radius:8px}.navl:hover{color:var(--ink);background:var(--panel2)}
        @media(max-width:600px){.top .brand .muted,.top .small{display:none}}`}</style>
    </header>
  );
}
