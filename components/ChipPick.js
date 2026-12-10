'use client';

// Выбор кнопками вместо выпадающего списка. options: [{ value, label, color? }]
export default function ChipPick({ label, options, value, onChange, multi = false }) {
  const isOn = (v) => (multi ? (value || []).includes(v) : value === v);
  const click = (v) => {
    if (!multi) return onChange(v);
    const cur = value || [];
    onChange(cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
  };
  return (
    <div className="cp">
      {label && <div className="muted small">{label}</div>}
      <div className="chips" role={multi ? 'group' : 'radiogroup'} aria-label={label}>
        {options.map((o) => (
          <button
            type="button"
            key={o.value}
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={isOn(o.value)}
            className={`chip cpc${isOn(o.value) ? ' on' : ''}`}
            style={o.color ? { '--cc': o.color } : undefined}
            onClick={() => click(o.value)}
          >
            {o.color && <span className="cpd" />}{o.label}
          </button>
        ))}
      </div>
      <style>{`
        .cp{display:grid;gap:6px}
        .cpc{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:6px 14px;font-size:14px}
        .cpd{width:10px;height:10px;border-radius:50%;background:var(--cc)}
        .cpc[style].on{background:var(--cc);border-color:var(--cc);color:#0d1015}
        .cpc[style].on .cpd{background:#0d1015}
        .cpc[style]:not(.on):hover{border-color:var(--cc)}
      `}</style>
    </div>
  );
}
