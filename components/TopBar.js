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
          <span className="sb-word">STRATBOOK</span>
        </Link>
        {children}
        <span className="sp" />
        <Link href="/" className="navl">Карты</Link>
        <Link href="/opponents" className="navl">Соперники</Link>
        <Link href="/team" className="navl">Состав</Link>
        {nick && <span className="muted small">{nick}</span>}
        <button className="btn ghost" onClick={logout}>Выйти</button>
      </div>
      <style>{`.sb-word{font:700 15px var(--f-head);letter-spacing:.32em;color:#c9ced6;padding-left:12px;margin-left:2px;border-left:2px solid var(--t);line-height:1}
        .navl{font-weight:600;color:var(--mute);padding:6px 8px;border-radius:8px}.navl:hover{color:var(--ink);background:var(--panel2)}
        @media(max-width:600px){.top .sb-word,.top .small{display:none}}`}</style>
    </header>
  );
}
