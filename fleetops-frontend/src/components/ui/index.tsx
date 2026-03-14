import { T, SC } from "../../theme";

// ─── DOT ──────────────────────────────────────────────────────────────────────
export function Dot({ s }: { s: string }) {
  const c = SC[s]?.color || T.muted;
  return (
    <span style={{
      width: 8, height: 8, borderRadius: "50%", background: c,
      display: "inline-block", flexShrink: 0,
      boxShadow: s === "online" ? `0 0 6px ${c}` : "none",
    }} />
  );
}

// ─── CHIP ─────────────────────────────────────────────────────────────────────
export function Chip({ children, color, bg }: { children: React.ReactNode; color?: string; bg?: string }) {
  return (
    <span style={{
      fontSize: 10, padding: "2px 8px", borderRadius: 4,
      background: bg || ((color || T.muted) + "18"), color: color || T.muted,
      fontWeight: 700, letterSpacing: "0.05em", whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

// ─── MINI BAR ─────────────────────────────────────────────────────────────────
export function MiniBar({ v }: { v: number }) {
  const c = v >= 85 ? T.red : v >= 65 ? T.yellow : T.orange;
  return (
    <div style={{ height: 3, borderRadius: 2, background: "rgba(255,255,255,0.08)" }}>
      <div style={{ height: "100%", width: `${v}%`, background: c, borderRadius: 2, transition: "width .5s" }} />
    </div>
  );
}

// ─── GAUGE ────────────────────────────────────────────────────────────────────
export function Gauge({ value, label }: { value: number; label: string }) {
  const r = 27, cx = 35, cy = 35, circ = 2 * Math.PI * r;
  const c = value >= 90 ? T.red : value >= 70 ? T.yellow : T.orange;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width={70} height={70}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={5} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={c} strokeWidth={5}
          strokeDasharray={circ} strokeDashoffset={circ - (value / 100) * circ}
          strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: "stroke-dashoffset .7s" }} />
        <text x={cx} y={cy + 5} textAnchor="middle" fill={T.text} fontSize={12} fontWeight="700" fontFamily="monospace">{value}%</text>
      </svg>
      <span style={{ fontSize: 9, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>{label}</span>
    </div>
  );
}

// ─── UPTIME BAR ───────────────────────────────────────────────────────────────
export function UptimeBar({ history = [] }: { history: boolean[] }) {
  const pct = history.length ? Math.round(history.filter(Boolean).length / history.length * 100) : 0;
  return (
    <div>
      <div style={{ display: "flex", gap: 2, marginBottom: 4 }}>
        {history.map((v, i) => (
          <div key={i} style={{ flex: 1, height: 14, borderRadius: 2, background: v ? "rgba(34,197,94,0.5)" : "rgba(239,68,68,0.4)" }} />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: 9, color: T.muted, fontFamily: "monospace" }}>-24h</span>
        <span style={{ fontSize: 10, color: T.muted, fontFamily: "monospace" }}>{pct}% uptime</span>
        <span style={{ fontSize: 9, color: T.muted, fontFamily: "monospace" }}>ahora</span>
      </div>
    </div>
  );
}

// ─── BTN ──────────────────────────────────────────────────────────────────────
type BtnVariant = "primary" | "outline" | "danger" | "ghost";

export function Btn({ children, onClick, variant = "primary", small, disabled, style: sx }: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: BtnVariant;
  small?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
}) {
  const styles: Record<BtnVariant, { bg: string; border: string; color: string }> = {
    primary: { bg: T.orange,      border: T.orange,                    color: "#fff"  },
    outline: { bg: "transparent", border: "rgba(255,255,255,0.12)",    color: T.muted },
    danger:  { bg: T.red,         border: T.red,                       color: "#fff"  },
    ghost:   { bg: T.bgHover,     border: T.border,                    color: T.text  },
  };
  const s = styles[variant];
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: small ? "5px 12px" : "8px 18px",
      borderRadius: 7, border: `1px solid ${s.border}`,
      background: disabled ? "rgba(255,255,255,0.04)" : s.bg,
      color: disabled ? T.muted : s.color,
      cursor: disabled ? "not-allowed" : "pointer",
      fontFamily: "inherit", fontWeight: 700,
      fontSize: small ? 11 : 13, whiteSpace: "nowrap",
      transition: "filter .15s, transform .1s", ...sx,
    }}
      onMouseEnter={e => !disabled && ((e.currentTarget as HTMLElement).style.filter = "brightness(1.12)")}
      onMouseLeave={e => ((e.currentTarget as HTMLElement).style.filter = "")}
    >{children}</button>
  );
}

// ─── FIELD ────────────────────────────────────────────────────────────────────
export function Field({ label, value, onChange, placeholder, type = "text", mono, textarea, rows = 3, hint }: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  mono?: boolean;
  textarea?: boolean;
  rows?: number;
  hint?: string;
}) {
  const base: React.CSSProperties = {
    width: "100%", padding: "9px 12px", borderRadius: 7,
    background: "rgba(255,255,255,0.04)", border: `1px solid ${T.border}`,
    color: T.text, fontSize: 13, outline: "none",
    fontFamily: mono ? "'Fira Code', monospace" : "inherit",
    resize: textarea ? "vertical" : "none",
    transition: "border-color .2s",
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && <label style={{ fontSize: 10, color: T.muted, letterSpacing: "0.08em", textTransform: "uppercase" }}>{label}</label>}
      {textarea
        ? <textarea value={value ?? ""} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows} style={base}
            onFocus={e => (e.target.style.borderColor = T.orange)}
            onBlur={e => (e.target.style.borderColor = T.border)} />
        : <input type={type} value={value ?? ""} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={base}
            onFocus={e => (e.target.style.borderColor = T.orange)}
            onBlur={e => (e.target.style.borderColor = T.border)} />
      }
      {hint && <span style={{ fontSize: 10, color: T.muted }}>{hint}</span>}
    </div>
  );
}

// ─── SEL ──────────────────────────────────────────────────────────────────────
export function Sel({ label, value, onChange, options }: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<string | { value: string; label: string }>;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && <label style={{ fontSize: 10, color: T.muted, letterSpacing: "0.08em", textTransform: "uppercase" }}>{label}</label>}
      <select value={value ?? ""} onChange={e => onChange(e.target.value)} style={{
        padding: "9px 12px", borderRadius: 7,
        background: "rgba(255,255,255,0.04)", border: `1px solid ${T.border}`,
        color: T.text, fontSize: 13, outline: "none", fontFamily: "inherit",
      }}>
        {options.map(o => {
          const v = typeof o === "string" ? o : o.value;
          const l = typeof o === "string" ? o : o.label;
          return <option key={v} value={v} style={{ background: T.bgCard }}>{l}</option>;
        })}
      </select>
    </div>
  );
}

// ─── MODAL ────────────────────────────────────────────────────────────────────
export function Modal({ title, sub, onClose, children, wide }: {
  title: string;
  sub?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20,
    }}>
      <div style={{
        background: T.bgCard, border: `1px solid ${T.border}`, borderRadius: 16,
        padding: 28, width: wide ? 700 : 500, maxWidth: "95vw", maxHeight: "92vh",
        overflowY: "auto", animation: "fadeIn .2s ease",
        boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 10, color: T.orange, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 4 }}>{sub}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: T.text, letterSpacing: "-.02em" }}>{title}</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 20, padding: 4 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
