'use client';
import { useEffect, useRef } from 'react';

// onBack: если есть — показывается «← Назад», и Esc возвращает на шаг, а не закрывает всё
export default function Modal({ title, onClose, onBack, backLabel = 'Назад', children, footer, headExtra }) {
  const ref = useRef(null);
  useEffect(() => {
    const k = (e) => {
      if (e.key !== 'Escape') return;
      const all = document.querySelectorAll('.modal-bg');
      if (all[all.length - 1] !== ref.current) return; // Esc только для верхнего окна
      if (e.target?.closest?.('.lb')) return;
      onBack ? onBack() : onClose();
    };
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [onClose, onBack]);
  return (
    <div className="modal-bg" ref={ref} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <div className="modal-h">
          {onBack && <button className="btn" onClick={onBack} title="Esc">← {backLabel}</button>}
          <h2>{title}</h2>
          {headExtra}
          <button className="btn ghost" onClick={onClose} aria-label="Закрыть">✕</button>
        </div>
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </div>
    </div>
  );
}
