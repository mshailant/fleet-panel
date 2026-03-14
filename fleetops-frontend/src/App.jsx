import { useState, useEffect, useRef, useCallback } from "react";

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const API = (import.meta.env.VITE_API_URL || "http://localhost:3000") + "/api";
const WS_BASE = API.replace(/^http/, "ws").replace("/api", "");

// ─── CINEXO PALETTE ───────────────────────────────────────────────────────────
// Primary navy:  #0f1b3d  (dark bg)
// Mid navy:      #162448  (cards/sidebar)
// Light navy:    #1e3060  (borders/hover)
// Orange:        #f97316  (accent/CTA)
// Orange dark:   #ea6b0a  (hover)
// White:         #ffffff
// Text muted:    #8fa3c8  (secondary text)

const T = {
  bg:        "#0b1528",
  bgCard:    "#112040",
  bgHover:   "#162c55",
  border:    "rgba(255,255,255,0.07)",
  borderAct: "#f97316",
  orange:    "#f97316",
  orangeHov: "#ea6b0a",
  navy:      "#162448",
  text:      "#e8edf5",
  muted:     "#7a95be",
  green:     "#22c55e",
  yellow:    "#fbbf24",
  red:       "#ef4444",
};

// ─── API HELPERS ──────────────────────────────────────────────────────────────
const getToken = () => localStorage.getItem("fleet_token");

async function api(method, path, body) {
  const r = await fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || r.statusText);
  return data;
}

// ─── STATUS CONFIG ────────────────────────────────────────────────────────────
const SC = {
  online:   { color: T.green,  bg: "rgba(34,197,94,0.1)",   label: "Online"      },
  degraded: { color: T.yellow, bg: "rgba(251,191,36,0.1)",  label: "Degradado"   },
  offline:  { color: T.red,    bg: "rgba(239,68,68,0.1)",   label: "Offline"     },
  unknown:  { color: T.muted,  bg: "rgba(122,149,190,0.1)", label: "Desconocido" },
};
const CC = { running: T.green, stopped: T.red, restarting: T.yellow };
const PLANS = ["Basic", "Pro", "Enterprise"];

// ─── SMALL COMPONENTS ─────────────────────────────────────────────────────────
function Dot({ s }) {
  const c = SC[s]?.color || T.muted;
  return (
    <span style={{
      width: 8, height: 8, borderRadius: "50%", background: c,
      display: "inline-block", flexShrink: 0,
      boxShadow: s === "online" ? `0 0 6px ${c}` : "none",
    }} />
  );
}

function Chip({ children, color, bg }) {
  return (
    <span style={{
      fontSize: 10, padding: "2px 8px", borderRadius: 4,
      background: bg || (color + "18"), color: color || T.muted,
      fontWeight: 700, letterSpacing: "0.05em", whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

function MiniBar({ v }) {
  const c = v >= 85 ? T.red : v >= 65 ? T.yellow : T.orange;
  return (
    <div style={{ height: 3, borderRadius: 2, background: "rgba(255,255,255,0.08)" }}>
      <div style={{ height: "100%", width: `${v}%`, background: c, borderRadius: 2, transition: "width .5s" }} />
    </div>
  );
}

function Gauge({ value, label }) {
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

function UptimeBar({ history = [] }) {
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

function Btn({ children, onClick, variant = "primary", small, disabled, style: sx }) {
  const styles = {
    primary: { bg: T.orange,    border: T.orange,    color: "#fff" },
    outline: { bg: "transparent", border: "rgba(255,255,255,0.12)", color: T.muted },
    danger:  { bg: T.red,       border: T.red,       color: "#fff" },
    ghost:   { bg: T.bgHover,   border: T.border,    color: T.text },
  };
  const s = styles[variant] || styles.primary;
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
      onMouseEnter={e => !disabled && (e.currentTarget.style.filter = "brightness(1.12)")}
      onMouseLeave={e => (e.currentTarget.style.filter = "")}
    >{children}</button>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", mono, textarea, rows = 3, hint }) {
  const base = {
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
            onFocus={e => e.target.style.borderColor = T.orange}
            onBlur={e => e.target.style.borderColor = T.border} />
        : <input type={type} value={value ?? ""} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={base}
            onFocus={e => e.target.style.borderColor = T.orange}
            onBlur={e => e.target.style.borderColor = T.border} />
      }
      {hint && <span style={{ fontSize: 10, color: T.muted }}>{hint}</span>}
    </div>
  );
}

function Sel({ label, value, onChange, options }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && <label style={{ fontSize: 10, color: T.muted, letterSpacing: "0.08em", textTransform: "uppercase" }}>{label}</label>}
      <select value={value ?? ""} onChange={e => onChange(e.target.value)} style={{
        padding: "9px 12px", borderRadius: 7,
        background: "rgba(255,255,255,0.04)", border: `1px solid ${T.border}`,
        color: T.text, fontSize: 13, outline: "none", fontFamily: "inherit",
      }}>
        {options.map(o => <option key={o.value ?? o} value={o.value ?? o} style={{ background: T.bgCard }}>{o.label ?? o}</option>)}
      </select>
    </div>
  );
}

function Modal({ title, sub, onClose, children, wide }) {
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

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function Login({ onLogin }) {
  const [user, setUser] = useState("admin");
  const [pass, setPass] = useState("");
  const [err, setErr]   = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true); setErr("");
    try {
      const r = await api("POST", "/auth/login", { username: user, password: pass });
      localStorage.setItem("fleet_token", r.token);
      onLogin(r.username);
    } catch (e) { setErr(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {/* Subtle background pattern */}
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(circle at 20% 50%, rgba(249,115,22,0.06) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(249,115,22,0.04) 0%, transparent 40%)`, pointerEvents: "none" }} />
      <div style={{ width: 380, padding: 40, background: T.bgCard, border: `1px solid ${T.border}`, borderRadius: 16, position: "relative", boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, background: `linear-gradient(135deg, ${T.orange}, #ff9a50)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>⬡</div>
          <div>
            <div style={{ fontWeight: 900, fontSize: 20, letterSpacing: "-.03em", color: T.text }}>
              cine<span style={{ color: T.orange }}>x</span>o
              <span style={{ fontWeight: 400, fontSize: 13, color: T.muted, marginLeft: 8 }}>fleet</span>
            </div>
            <div style={{ fontSize: 10, color: T.muted, letterSpacing: "0.1em" }}>PANEL DE CONTROL</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field label="Usuario" value={user} onChange={setUser} />
          <Field label="Contraseña" value={pass} onChange={setPass} type="password" />
          {err && <div style={{ fontSize: 12, color: T.red, padding: "8px 12px", background: "rgba(239,68,68,0.08)", borderRadius: 6, border: `1px solid rgba(239,68,68,0.2)` }}>{err}</div>}
          <Btn onClick={submit} disabled={loading}>{loading ? "Ingresando…" : "Ingresar"}</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── CLIENT FORM ──────────────────────────────────────────────────────────────
function ClientForm({ client = {}, onSave, onClose }) {
  const [f, setF] = useState({
    name: "", ip: "", agentPort: 9876, agentToken: "",
    sshUser: "root", sshPort: 22, sshAuthType: "key", sshPassword: "",
    urlApp: "", urlWeb: "", plan: "Basic", contact: "", notes: "",
    owncloudFolder: "", version: "v1.0.0", latestAvailable: "v2.5.0",
    ...client,
  });
  const [keyFile, setKeyFile] = useState(null);
  const [saving, setSaving]   = useState(false);
  const set = k => v => setF(p => ({ ...p, [k]: v }));

  const save = async () => {
    if (!f.name || !f.ip) return;
    setSaving(true);
    try {
      const method = client.id ? "PUT" : "POST";
      const saved  = await api(method, client.id ? `/clients/${client.id}` : "/clients", f);
      if (keyFile && saved.id) {
        const fd = new FormData();
        fd.append("key", keyFile);
        await fetch(`${API}/clients/${saved.id}/ssh-key`, {
          method: "POST", headers: { Authorization: `Bearer ${getToken()}` }, body: fd,
        });
      }
      onSave(saved);
    } catch (e) { alert(e.message); }
    setSaving(false);
  };

  return (
    <Modal title={client.id ? "Editar Cliente" : "Nuevo Cliente"} sub="Fleet Management" onClose={onClose} wide>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Field label="Nombre" value={f.name} onChange={set("name")} placeholder="Cine Lumière" />
        <Sel label="Plan" value={f.plan} onChange={set("plan")} options={PLANS} />
        <Field label="IP del Servidor" value={f.ip} onChange={set("ip")} placeholder="190.12.34.56" mono />
        <Field label="Puerto del Agente" value={String(f.agentPort)} onChange={v => set("agentPort")(+v)} placeholder="9876" mono />
        <div style={{ gridColumn: "1/-1" }}>
          <Field label="Token del Agente" value={f.agentToken} onChange={set("agentToken")} placeholder="tok-abc123" mono hint="Se genera al crear el cliente en el panel" />
        </div>

        {/* SSH section */}
        <div style={{ gridColumn: "1/-1", borderTop: `1px solid ${T.border}`, paddingTop: 16, marginTop: 4 }}>
          <div style={{ fontSize: 10, color: T.orange, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>Acceso SSH</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
            <Field label="Usuario SSH" value={f.sshUser} onChange={set("sshUser")} placeholder="root" mono />
            <Field label="Puerto SSH" value={String(f.sshPort)} onChange={v => set("sshPort")(+v)} placeholder="22" mono hint="Puede ser 22, 2222, etc." />
            <Sel label="Autenticación" value={f.sshAuthType} onChange={set("sshAuthType")}
              options={[{ value: "key", label: "Clave privada" }, { value: "password", label: "Contraseña" }]} />
          </div>
          <div style={{ marginTop: 14 }}>
            {f.sshAuthType === "password"
              ? <Field label="Contraseña SSH" value={f.sshPassword} onChange={set("sshPassword")} type="password" hint="Se guarda cifrada (AES-256)" />
              : (
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <label style={{ fontSize: 10, color: T.muted, letterSpacing: "0.08em", textTransform: "uppercase" }}>Clave Privada (.pem / id_rsa)</label>
                  <input type="file" onChange={e => setKeyFile(e.target.files[0])}
                    style={{ fontSize: 12, color: T.muted, background: "rgba(255,255,255,0.03)", border: `1px solid ${T.border}`, borderRadius: 7, padding: "8px 12px" }} />
                  {client.sshKeyPath && <span style={{ fontSize: 10, color: T.muted }}>Actual: {client.sshKeyPath.split("/").pop()}</span>}
                </div>
              )}
          </div>
        </div>

        <Field label="URL Aplicación" value={f.urlApp} onChange={set("urlApp")} placeholder="https://cine.cinexo.com" />
        <Field label="URL Web del Cliente" value={f.urlWeb} onChange={set("urlWeb")} placeholder="https://cinelumieres.com.ar" />
        <Field label="Contacto" value={f.contact} onChange={set("contact")} placeholder="Nombre · email · tel" />
        <Field label="Carpeta OwnCloud" value={f.owncloudFolder} onChange={set("owncloudFolder")} placeholder="/backups/cinelumieres" mono />
        <Field label="Versión instalada" value={f.version} onChange={set("version")} placeholder="v2.5.0" mono />
        <Field label="Versión disponible" value={f.latestAvailable} onChange={set("latestAvailable")} placeholder="v2.5.0" mono />
        <div style={{ gridColumn: "1/-1" }}>
          <Field label="Notas internas" value={f.notes} onChange={set("notes")} placeholder="Observaciones, horarios, configuraciones especiales…" textarea rows={3} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 24, justifyContent: "flex-end" }}>
        <Btn variant="outline" onClick={onClose}>Cancelar</Btn>
        <Btn onClick={save} disabled={saving}>{saving ? "Guardando…" : "Guardar Cliente"}</Btn>
      </div>
    </Modal>
  );
}

// ─── SSH TERMINAL ─────────────────────────────────────────────────────────────
function SSHTerminal({ client, onClose }) {
  const termRef = useRef(null);
  const xtermRef = useRef(null);
  const wsRef  = useRef(null);
  const fitRef = useRef(null);
  const [status, setStatus] = useState("connecting");
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    const load = async () => {
      if (!window.Terminal) {
        await Promise.all([
          new Promise(r => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xterm/5.3.0/xterm.min.js"; s.onload = r; document.head.appendChild(s); }),
          new Promise(r => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://cdnjs.cloudflare.com/ajax/libs/xterm/5.3.0/xterm.min.css"; l.onload = r; document.head.appendChild(l); }),
        ]);
        await new Promise(r => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xterm/5.3.0/addon-fit.min.js"; s.onload = r; document.head.appendChild(s); });
      }

      const term = new window.Terminal({
        theme: {
          background: "#080e1c",
          foreground: T.text,
          cursor: T.orange,
          selectionBackground: "rgba(249,115,22,0.3)",
        },
        fontFamily: "'Fira Code', 'Cascadia Code', monospace",
        fontSize: 13, lineHeight: 1.4, cursorBlink: true,
      });

      const fit = new window.FitAddon.FitAddon();
      term.loadAddon(fit);
      term.open(termRef.current);
      fit.fit();
      xtermRef.current = term;
      fitRef.current   = fit;

      const ws = new WebSocket(`${WS_BASE}/ws/ssh`);
      wsRef.current = ws;

      ws.onopen = () => ws.send(JSON.stringify({ type: "auth", token: getToken(), clientId: client.id, cols: term.cols, rows: term.rows }));
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === "data")  { term.write(msg.data); setStatus("open"); }
        if (msg.type === "close") { term.write("\r\n\x1b[31m[Conexión cerrada]\x1b[0m\r\n"); setStatus("closed"); }
        if (msg.type === "error") { term.write(`\r\n\x1b[31m✗ ${msg.message}\x1b[0m\r\n`); setStatus("error"); setErrMsg(msg.message); }
      };
      ws.onclose = () => setStatus(s => s === "open" ? "closed" : s);
      term.onData(d => ws.readyState === 1 && ws.send(JSON.stringify({ type: "data", data: d })));

      const onResize = () => { fit.fit(); ws.readyState === 1 && ws.send(JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows })); };
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    };
    load();
    return () => { wsRef.current?.close(); xtermRef.current?.dispose(); };
  }, []);

  const statusColor = { connecting: T.yellow, open: T.green, closed: T.muted, error: T.red }[status];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(5,10,20,0.95)", backdropFilter: "blur(10px)", display: "flex", flexDirection: "column", zIndex: 2000, padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, flexShrink: 0 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor }} />
        <span style={{ fontFamily: "monospace", fontSize: 13, color: T.text }}>SSH · {client.name} · {client.ip}:{client.sshPort || 22}</span>
        <Chip color={statusColor}>{status.toUpperCase()}</Chip>
        <div style={{ flex: 1 }} />
        <Btn small variant="ghost" onClick={() => fitRef.current?.fit()}>⟳ Fit</Btn>
        <Btn small variant="danger" onClick={onClose}>✕ Cerrar</Btn>
      </div>
      {errMsg && <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 8, fontSize: 13, color: T.red, marginBottom: 10 }}>{errMsg}</div>}
      <div ref={termRef} style={{ flex: 1, borderRadius: 10, overflow: "hidden", border: `1px solid ${T.border}` }} />
    </div>
  );
}

// ─── STREAMING MODAL (update / backup) ────────────────────────────────────────
function StreamModal({ title, sub, confirmContent, endpoint, method = "POST", body = {}, onClose, onSuccess, accentColor }) {
  const [step, setStep] = useState("confirm");
  const [log, setLog]   = useState([]);
  const [prog, setProg] = useState(0);
  const accent = accentColor || T.orange;

  const run = async () => {
    setStep("running");
    try {
      const r = await fetch(`${API}${endpoint}`, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify(body),
      });
      const reader = r.body.getReader();
      const dec    = new TextDecoder();
      let buf = "";
      let i = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop();
        for (const part of parts) {
          if (!part.startsWith("data:")) continue;
          const msg = JSON.parse(part.slice(5).trim());
          setLog(l => [...l, { text: msg.data, type: msg.type }]);
          setProg(p => Math.min(p + 8, msg.type === "done" ? 100 : 92));
          if (msg.type === "done") { setStep("done"); onSuccess?.(); }
          if (msg.type === "error") setStep("done");
        }
      }
    } catch (e) {
      setLog(l => [...l, { text: `✗ ${e.message}`, type: "error" }]);
      setStep("done");
    }
  };

  return (
    <Modal title={title} sub={sub} onClose={onClose}>
      {step === "confirm" && (
        <>
          {confirmContent}
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <Btn variant="outline" onClick={onClose}>Cancelar</Btn>
            <Btn onClick={run} style={{ background: accent, borderColor: accent }}>Confirmar</Btn>
          </div>
        </>
      )}
      {(step === "running" || step === "done") && (
        <>
          {step === "running" && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: T.muted, marginBottom: 5 }}>
                <span>Progreso</span><span style={{ fontFamily: "monospace" }}>{prog}%</span>
              </div>
              <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.07)" }}>
                <div style={{ height: "100%", width: `${prog}%`, background: accent, borderRadius: 2, transition: "width .4s" }} />
              </div>
            </div>
          )}
          <div style={{ background: "#06080f", borderRadius: 10, padding: 16, fontFamily: "'Fira Code', monospace", fontSize: 12, lineHeight: 1.9, minHeight: 180, border: `1px solid ${T.border}`, marginBottom: 14, maxHeight: 300, overflowY: "auto" }}>
            {log.map((l, i) => (
              <div key={i} style={{ color: l.type === "done" ? T.green : l.type === "error" ? T.red : l.text?.startsWith("$") ? T.orange : T.muted }}>{l.text}</div>
            ))}
            {step === "running" && <span style={{ animation: "blink 1s infinite", color: accent }}>█</span>}
          </div>
          {step === "done" && <Btn onClick={onClose} style={{ background: accent, borderColor: accent }}>Cerrar</Btn>}
        </>
      )}
    </Modal>
  );
}

// ─── SETTINGS MODAL ───────────────────────────────────────────────────────────
function SettingsModal({ settings, onSave, onClose, onPropagateVersion, clientCount }) {
  const [f, setF]           = useState({ owncloud_url: "", owncloud_user: "", owncloud_pass: "", ...settings });
  const [newVersion, setNewVersion] = useState("");
  const [propagating, setPropagating] = useState(false);
  const [propagated, setPropagated]   = useState(false);
  const set = k => v => setF(p => ({ ...p, [k]: v }));

  const save = async () => { await api("PUT", "/settings", f); onSave(f); onClose(); };

  const propagate = async () => {
    if (!newVersion) return;
    setPropagating(true);
    await onPropagateVersion(newVersion);
    setPropagating(false);
    setPropagated(true);
    setTimeout(() => setPropagated(false), 3000);
  };

  return (
    <Modal title="Configuración" sub="Sistema · Global" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

        {/* ── Global version release ── */}
        <div style={{ background: "rgba(249,115,22,0.05)", border: "1px solid rgba(249,115,22,0.2)", borderRadius: 12, padding: 18 }}>
          <div style={{ fontSize: 10, color: T.orange, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>
            Nueva versión disponible — propagar a todos los clientes
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
            <div style={{ flex: 1 }}>
              <Field label="Versión" value={newVersion} onChange={setNewVersion}
                placeholder="v7.3.40" mono
                hint={`Se va a marcar como disponible en los ${clientCount} clientes`} />
            </div>
            <Btn onClick={propagate} disabled={!newVersion || propagating}
              style={{ background: propagated ? T.green : T.orange, borderColor: propagated ? T.green : T.orange, marginBottom: 20 }}>
              {propagated ? "✓ Propagado" : propagating ? "Propagando…" : `↑ Propagar a todos`}
            </Btn>
          </div>
          <div style={{ fontSize: 11, color: T.muted, marginTop: 4 }}>
            Esto actualiza <strong style={{ color: T.text }}>"Versión disponible"</strong> en todos los clientes.
            El botón de update aparece automáticamente en cada uno en el próximo ciclo de métricas.
          </div>
        </div>

        {/* ── OwnCloud ── */}
        <div>
          <div style={{ fontSize: 10, color: T.orange, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>OwnCloud WebDAV</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Field label="URL WebDAV base" value={f.owncloud_url} onChange={set("owncloud_url")} placeholder="https://owncloud.ejemplo.com/remote.php/dav/files/admin/" mono />
            <Field label="Usuario" value={f.owncloud_user} onChange={set("owncloud_user")} />
            <Field label="Contraseña / App Token" value={f.owncloud_pass} onChange={set("owncloud_pass")} type="password"
              hint={settings?.owncloud_pass_set ? "Ya hay una contraseña guardada. Escribí para reemplazar." : ""} />
            <div style={{ background: "rgba(249,115,22,0.06)", border: "1px solid rgba(249,115,22,0.15)", borderRadius: 8, padding: 12, fontSize: 11, color: T.muted, lineHeight: 1.8 }}>
              URL típica: <span style={{ fontFamily: "monospace", color: T.orange }}>https://tu-owncloud.com/remote.php/dav/files/USUARIO/</span>
            </div>
          </div>
        </div>

      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 24, justifyContent: "flex-end" }}>
        <Btn variant="outline" onClick={onClose}>Cancelar</Btn>
        <Btn onClick={save}>Guardar</Btn>
      </div>
    </Modal>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function FleetOps() {
  const [authed,   setAuthed]   = useState(!!getToken());
  const [username, setUsername] = useState("");
  const [clients,  setClients]  = useState(null);
  const [settings, setSettings] = useState({});
  const [selected, setSelected] = useState(null);
  const [tab,      setTab]      = useState("overview");
  const [filter,   setFilter]   = useState("all");
  const [modal,    setModal]    = useState(null);
  const [loading,  setLoading]  = useState(false);

  const loadAll = useCallback(async () => {
    if (!getToken()) return;
    setLoading(true);
    try {
      const [cs, st] = await Promise.all([api("GET", "/clients"), api("GET", "/settings")]);
      setClients(cs);
      setSettings(st);
    } catch (e) {
      if (e.message.includes("401")) { localStorage.removeItem("fleet_token"); setAuthed(false); }
    }
    setLoading(false);
  }, []);

  useEffect(() => { if (authed) loadAll(); }, [authed, loadAll]);

  // Propagate a new version to all clients at once
  const propagateVersion = async (newVersion) => {
    if (!newVersion || !clients?.length) return;
    await Promise.all(clients.map(c =>
      api("PUT", `/clients/${c.id}`, { latestAvailable: newVersion })
    ));
    await loadAll();
  };

  const detail = selected ? clients?.find(c => c.id === selected) : null;
  const counts = clients
    ? { online: clients.filter(c => c.status === "online").length, degraded: clients.filter(c => c.status === "degraded").length, offline: clients.filter(c => c.status === "offline").length, updates: clients.filter(c => c.pendingUpdate).length }
    : {};
  const filtered = (clients || []).filter(c =>
    filter === "all" ? true : filter === "updates" ? c.pendingUpdate : c.status === filter
  );

  const deleteClient = async (id) => {
    if (!confirm("¿Eliminar este cliente?")) return;
    await api("DELETE", `/clients/${id}`);
    setClients(cs => cs.filter(c => c.id !== id));
    if (selected === id) setSelected(null);
  };

  if (!authed) return <Login onLogin={u => { setAuthed(true); setUsername(u); }} />;

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: "'Syne', sans-serif", color: T.text, display: "flex", flexDirection: "column" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800;900&family=Fira+Code:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(249,115,22,0.3); border-radius: 2px; }
        select option { background: ${T.bgCard}; }
        textarea, input { font-family: inherit; }
        @keyframes pulse  { 0%,100%{opacity:1} 50%{opacity:.3} }
        @keyframes blink  { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        .rh:hover { background: ${T.bgHover} !important; cursor: pointer; }
        .tab-btn:hover { color: ${T.text} !important; }
      `}</style>

      {/* ── HEADER ── */}
      <header style={{ background: T.bgCard, borderBottom: `1px solid ${T.border}`, padding: "0 24px", display: "flex", alignItems: "center", gap: 16, height: 60, flexShrink: 0 }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginRight: 8 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: `linear-gradient(135deg, ${T.orange}, #ff9a50)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>⬡</div>
          <div>
            <div style={{ fontWeight: 900, fontSize: 16, letterSpacing: "-.03em", lineHeight: 1 }}>
              cine<span style={{ color: T.orange }}>x</span>o <span style={{ fontWeight: 400, color: T.muted, fontSize: 13 }}>fleet</span>
            </div>
            <div style={{ fontSize: 9, color: T.muted, letterSpacing: "0.12em", textTransform: "uppercase" }}>Panel de control</div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ width: 1, height: 30, background: T.border }} />

        <span style={{ fontSize: 12, color: T.muted }}>{clients?.length ?? "…"} clientes · {username}</span>
        <div style={{ flex: 1 }} />

        <Btn small variant="ghost" onClick={loadAll} disabled={loading}>{loading ? "⟳" : "⟳ Sync"}</Btn>
        <Btn small variant="ghost" onClick={() => setModal("settings")}>⚙ Config</Btn>
        <Btn small onClick={() => setModal("add")}>+ Cliente</Btn>
        <Btn small variant="outline" onClick={() => { localStorage.removeItem("fleet_token"); setAuthed(false); }}>Salir</Btn>
      </header>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* ── SIDEBAR ── */}
        <aside style={{ width: 295, background: T.bgCard, borderRight: `1px solid ${T.border}`, display: "flex", flexDirection: "column", flexShrink: 0, overflow: "hidden" }}>

          {/* Stats bar */}
          <div style={{ padding: "10px 12px", borderBottom: `1px solid ${T.border}`, display: "flex", gap: 5 }}>
            {[
              ["all",      "Todo",    clients?.length ?? 0, T.muted],
              ["online",   "Online",  counts.online,        T.green],
              ["degraded", "Warn",    counts.degraded,      T.yellow],
              ["offline",  "Off",     counts.offline,       T.red],
              ["updates",  "Updates", counts.updates,       T.orange],
            ].map(([k, l, v, c]) => (
              <button key={k} onClick={() => setFilter(f => f === k ? "all" : k)} style={{
                flex: 1, padding: "7px 2px", borderRadius: 7,
                border: `1px solid ${filter === k ? c : T.border}`,
                background: filter === k ? `${c}14` : "transparent",
                cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 1, transition: "all .2s"
              }}>
                <span style={{ fontSize: 15, fontWeight: 800, color: c, fontFamily: "monospace" }}>{v ?? "…"}</span>
                <span style={{ fontSize: 8, color: T.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>{l}</span>
              </button>
            ))}
          </div>

          {/* Client list */}
          <div style={{ flex: 1, overflowY: "auto", padding: "8px" }}>
            {!clients && <div style={{ padding: "24px 0", textAlign: "center", color: T.muted, fontSize: 12, fontFamily: "monospace" }}>Cargando…</div>}
            {clients && filtered.length === 0 && <div style={{ padding: "24px 0", textAlign: "center", color: T.muted, fontSize: 12 }}>Sin resultados</div>}
            {filtered.map((c, i) => {
              const active = selected === c.id;
              return (
                <div key={c.id} className="rh"
                  onClick={() => { setSelected(active ? null : c.id); setTab("overview"); }}
                  style={{
                    padding: "11px 13px", borderRadius: 9, marginBottom: 5,
                    border: `1px solid ${active ? T.orange : T.border}`,
                    background: active ? "rgba(249,115,22,0.07)" : "rgba(255,255,255,0.01)",
                    animation: `fadeIn .2s ease ${i * .03}s both`, transition: "border-color .2s, background .2s",
                  }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <Dot s={c.status} />
                      <span style={{ fontWeight: 700, fontSize: 13 }}>{c.name}</span>
                    </div>
                    <div style={{ display: "flex", gap: 4 }}>
                      {c.pendingUpdate && <Chip color={T.orange} bg="rgba(249,115,22,0.12)">UPD</Chip>}
                      <Chip color={SC[c.status]?.color} bg={SC[c.status]?.bg}>{c.plan}</Chip>
                    </div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: c.status !== "offline" ? 8 : 0 }}>
                    <span style={{ fontFamily: "monospace", fontSize: 10, color: T.muted }}>{c.ip}</span>
                    <span style={{ fontFamily: "monospace", fontSize: 10, color: T.muted }}>{c.version}</span>
                  </div>
                  {c.status !== "offline" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      {[["CPU", c.cpu], ["RAM", c.ram], ["Disk", c.disk]].map(([l, v]) => (
                        <div key={l} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 8, color: T.muted, width: 24, textTransform: "uppercase" }}>{l}</span>
                          <div style={{ flex: 1 }}><MiniBar v={v} /></div>
                          <span style={{ fontSize: 8, fontFamily: "monospace", color: v > 85 ? T.red : T.muted, width: 28, textAlign: "right" }}>{v}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* ── DETAIL PANEL ── */}
        {detail ? (
          <main style={{ flex: 1, overflowY: "auto", animation: "fadeIn .2s ease" }}>
            {/* Orange top accent bar */}
            <div style={{ height: 3, background: `linear-gradient(90deg, ${T.orange}, #ff9a50, transparent)` }} />
            <div style={{ padding: "20px 28px" }}>

              {/* Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 5 }}>
                    <Dot s={detail.status} />
                    <h1 style={{ fontSize: 24, fontWeight: 900, letterSpacing: "-.03em" }}>{detail.name}</h1>
                    <Chip color={SC[detail.status]?.color} bg={SC[detail.status]?.bg}>{SC[detail.status]?.label}</Chip>
                    <Chip color={T.orange} bg="rgba(249,115,22,0.1)">{detail.plan}</Chip>
                  </div>
                  <div style={{ fontFamily: "monospace", fontSize: 11, color: T.muted }}>
                    {detail.ip}:{detail.agentPort} · Uptime: {detail.uptime}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  <Btn small variant="ghost" onClick={() => setModal("ssh")}>⌨ SSH</Btn>
                  {detail.pendingUpdate && <Btn small onClick={() => setModal("update")}>↑ {detail.latestAvailable}</Btn>}
                  <Btn small style={{ background: T.green, borderColor: T.green, color: "#fff" }} onClick={() => setModal("backup")}>↓ Backup</Btn>
                  <Btn small variant="ghost" onClick={() => setModal("edit")}>✎ Editar</Btn>
                  <Btn small variant="danger" onClick={() => deleteClient(detail.id)}>✕</Btn>
                </div>
              </div>

              {/* URL pills */}
              {(detail.urlApp || detail.urlWeb) && (
                <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
                  {detail.urlApp && (
                    <a href={detail.urlApp} target="_blank" rel="noreferrer" style={{ padding: "5px 14px", borderRadius: 20, background: "rgba(249,115,22,0.1)", border: "1px solid rgba(249,115,22,0.25)", color: T.orange, fontSize: 12, textDecoration: "none", fontFamily: "monospace", display: "flex", alignItems: "center", gap: 6 }}>
                      ⚡ {detail.urlApp}
                    </a>
                  )}
                  {detail.urlWeb && (
                    <a href={detail.urlWeb} target="_blank" rel="noreferrer" style={{ padding: "5px 14px", borderRadius: 20, background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", color: T.green, fontSize: 12, textDecoration: "none", fontFamily: "monospace", display: "flex", alignItems: "center", gap: 6 }}>
                      🌐 {detail.urlWeb}
                    </a>
                  )}
                </div>
              )}

              {/* Tabs */}
              <div style={{ display: "flex", borderBottom: `1px solid ${T.border}`, marginBottom: 22 }}>
                {[["overview","Resumen"],["containers","Contenedores"],["logs","Logs"],["backups","Backups"],["info","Info"]].map(([k, l]) => (
                  <button key={k} className="tab-btn" onClick={() => setTab(k)} style={{
                    padding: "9px 18px", background: "none", border: "none",
                    borderBottom: `2px solid ${tab === k ? T.orange : "transparent"}`,
                    color: tab === k ? T.text : T.muted,
                    cursor: "pointer", fontFamily: "inherit", fontWeight: 700,
                    fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", transition: "color .2s",
                  }}>
                    {l}{k === "backups" && detail.backups?.length > 0 ? ` (${detail.backups.length})` : ""}
                  </button>
                ))}
              </div>

              {/* ── OVERVIEW ── */}
              {tab === "overview" && (
                <div style={{ animation: "fadeIn .2s" }}>
                  <div style={{ display: "flex", gap: 24, marginBottom: 24, flexWrap: "wrap" }}>
                    <Gauge value={detail.cpu || 0} label="CPU" />
                    <Gauge value={detail.ram || 0} label="RAM" />
                    <Gauge value={detail.disk || 0} label="Disco" />
                  </div>
                  <div style={{ marginBottom: 22 }}>
                    <div style={{ fontSize: 9, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>Disponibilidad · últimas 24h</div>
                    <UptimeBar history={detail.history} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(155px,1fr))", gap: 10 }}>
                    {[["Versión", detail.version],["Disponible", detail.latestAvailable],["Uptime", detail.uptime],["Plan", detail.plan],["OwnCloud", detail.owncloudFolder||"—"],["Última sync", detail.lastSeen ? new Date(detail.lastSeen).toLocaleTimeString("es") : "—"]].map(([k, v]) => (
                      <div key={k} style={{ padding: "13px 15px", borderRadius: 10, background: "rgba(255,255,255,0.025)", border: `1px solid ${T.border}` }}>
                        <div style={{ fontSize: 9, color: T.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 5 }}>{k}</div>
                        <div style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: k === "Disponible" && v !== detail.version ? T.green : T.text, wordBreak: "break-all" }}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── CONTAINERS ── */}
              {tab === "containers" && (
                <div style={{ animation: "fadeIn .2s" }}>
                  {detail.containers?.map(c => (
                    <div key={c.name} style={{ padding: "14px 18px", borderRadius: 10, border: `1px solid ${T.border}`, background: "rgba(255,255,255,0.02)", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: CC[c.status] || T.muted }} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{c.name}</div>
                          <div style={{ fontFamily: "monospace", fontSize: 11, color: T.muted, marginTop: 2 }}>{c.image}</div>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: CC[c.status] || T.muted }}>{c.status}</div>
                        <div style={{ fontSize: 10, color: T.muted, fontFamily: "monospace" }}>{c.uptime}</div>
                      </div>
                    </div>
                  ))}
                  {!detail.containers?.length && <div style={{ textAlign: "center", color: T.muted, padding: "40px 0" }}>Sin datos de contenedores</div>}
                </div>
              )}

              {/* ── LOGS ── */}
              {tab === "logs" && (
                <div style={{ animation: "fadeIn .2s", background: "#06080f", borderRadius: 10, padding: "14px 18px", fontFamily: "'Fira Code', monospace", fontSize: 12, lineHeight: 1.9, border: `1px solid ${T.border}`, minHeight: 200 }}>
                  {detail.logs?.map((l, i) => {
                    const line = l.line || l;
                    return <div key={i} style={{ color: line.includes("ERROR")||line.includes("FATAL") ? T.red : line.includes("WARN") ? T.yellow : T.muted }}>{line}</div>;
                  })}
                  {!detail.logs?.length && <div style={{ color: T.muted }}>Sin logs cacheados. Usá el botón SSH → logs en vivo.</div>}
                </div>
              )}

              {/* ── BACKUPS ── */}
              {tab === "backups" && (
                <div style={{ animation: "fadeIn .2s" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <span style={{ fontSize: 13, color: T.muted }}>{detail.backups?.length || 0} backups registrados</span>
                    <Btn small style={{ background: T.green, borderColor: T.green, color: "#fff" }} onClick={() => setModal("backup")}>+ Nuevo Backup</Btn>
                  </div>
                  {detail.backups?.map((b, i) => (
                    <div key={i} style={{ padding: "13px 18px", borderRadius: 10, border: `1px solid ${T.border}`, background: "rgba(255,255,255,0.02)", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontFamily: "monospace", fontSize: 12, color: T.text, marginBottom: 3 }}>{b.filename}</div>
                        <div style={{ fontSize: 11, color: T.muted }}>{new Date(b.date).toLocaleString("es-AR")} · {b.sizeMb} MB</div>
                      </div>
                      <Chip color={T.green} bg="rgba(34,197,94,0.1)">{b.status}</Chip>
                    </div>
                  ))}
                  {!detail.backups?.length && <div style={{ textAlign: "center", color: T.muted, padding: "40px 0" }}>Sin backups todavía</div>}
                </div>
              )}

              {/* ── INFO ── */}
              {tab === "info" && (
                <div style={{ animation: "fadeIn .2s", display: "flex", flexDirection: "column", gap: 14 }}>

                  {/* ── Agent connection box ── */}
                  <div style={{ background: "rgba(249,115,22,0.05)", border: `1px solid rgba(249,115,22,0.2)`, borderRadius: 12, padding: 18 }}>
                    <div style={{ fontSize: 10, color: T.orange, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 14 }}>
                      Configuración del Agente — copiar al .env del cliente
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {[
                        ["CLIENT_ID",    detail.id],
                        ["AGENT_TOKEN",  detail.agentToken || "⚠ no configurado — editá el cliente"],
                        ["PANEL_WS_URL", "wss://TU_DOMINIO/ws/agent"],
                      ].map(([k, v]) => (
                        <div key={k} style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(0,0,0,0.25)", borderRadius: 8, padding: "10px 14px" }}>
                          <span style={{ fontSize: 10, color: T.muted, width: 110, flexShrink: 0, fontFamily: "monospace" }}>{k}</span>
                          <span style={{ fontFamily: "monospace", fontSize: 12, color: T.text, flex: 1, wordBreak: "break-all" }}>{v}</span>
                          <button onClick={() => navigator.clipboard.writeText(v)}
                            style={{ background: "rgba(249,115,22,0.15)", border: "1px solid rgba(249,115,22,0.25)", borderRadius: 5, color: T.orange, cursor: "pointer", fontSize: 10, padding: "4px 10px", flexShrink: 0, fontFamily: "inherit" }}>
                            copiar
                          </button>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(0,0,0,0.2)", borderRadius: 8, fontFamily: "monospace", fontSize: 11, color: T.muted, lineHeight: 2 }}>
                      <div style={{ color: T.muted, marginBottom: 4 }}># .env del servidor del cliente:</div>
                      <div>PANEL_WS_URL=wss://TU_DOMINIO/ws/agent</div>
                      <div>CLIENT_ID=<span style={{ color: T.orange }}>{detail.id}</span></div>
                      <div>AGENT_TOKEN=<span style={{ color: T.orange }}>{detail.agentToken || "???"}</span></div>
                    </div>
                  </div>

                  {/* ── Info grid ── */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {[
                      ["Contacto", detail.contact||"—"],
                      ["Servidor", `${detail.ip}:${detail.agentPort}`],
                      ["SSH", `${detail.sshUser||"root"}@${detail.ip}:${detail.sshPort||22} (${detail.sshAuthType})`],
                      ["OwnCloud Folder", detail.owncloudFolder||"—"],
                    ].map(([k, v]) => (
                      <div key={k} style={{ padding: "13px 15px", borderRadius: 10, background: "rgba(255,255,255,0.025)", border: `1px solid ${T.border}` }}>
                        <div style={{ fontSize: 9, color: T.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 5 }}>{k}</div>
                        <div style={{ fontFamily: "monospace", fontSize: 12, color: T.text, wordBreak: "break-all" }}>{v}</div>
                      </div>
                    ))}
                    {detail.notes && (
                      <div style={{ gridColumn: "1/-1", padding: "13px 15px", borderRadius: 10, background: "rgba(255,255,255,0.025)", border: `1px solid ${T.border}` }}>
                        <div style={{ fontSize: 9, color: T.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 7 }}>Notas</div>
                        <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{detail.notes}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </main>
        ) : (
          <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 14 }}>
            <div style={{ fontSize: 52, opacity: 0.15 }}>⬡</div>
            <div style={{ fontSize: 13, color: T.muted, fontFamily: "monospace" }}>Seleccioná un cliente para ver el detalle</div>
          </main>
        )}
      </div>

      {/* ── MODALS ── */}
      {modal === "add"  && <ClientForm onSave={c => { setClients(cs => [...(cs||[]), c]); setSelected(c.id); setModal(null); }} onClose={() => setModal(null)} />}
      {modal === "edit" && detail && <ClientForm client={detail} onSave={c => { setClients(cs => cs.map(x => x.id === c.id ? c : x)); setModal(null); }} onClose={() => setModal(null)} />}

      {modal === "update" && detail && (
        <StreamModal
          title={`Actualizar · ${detail.name}`} sub="Docker Update"
          accentColor={T.orange}
          confirmContent={
            <div style={{ background: "rgba(249,115,22,0.06)", border: "1px solid rgba(249,115,22,0.15)", borderRadius: 10, padding: 16, marginBottom: 18, fontSize: 13, color: T.muted, lineHeight: 1.9 }}>
              <div><span style={{ color: T.muted }}>De:</span> <span style={{ fontFamily: "monospace", color: T.yellow }}>{detail.version}</span> → <span style={{ fontFamily: "monospace", color: T.green }}>{detail.latestAvailable}</span></div>
              docker-compose pull → up -d → migraciones<br/>
              <span style={{ color: T.yellow }}>⚠ ~30s de downtime</span>
            </div>
          }
          endpoint={`/clients/${detail.id}/agent/update`}
          body={{ version: detail.latestAvailable }}
          onClose={() => setModal(null)}
          onSuccess={() => { loadAll(); }}
        />
      )}

      {modal === "backup" && detail && (
        <StreamModal
          title={`Backup DB · ${detail.name}`} sub="OwnCloud WebDAV"
          accentColor={T.green}
          confirmContent={
            <div style={{ background: "rgba(34,197,94,0.05)", border: "1px solid rgba(34,197,94,0.12)", borderRadius: 10, padding: 16, marginBottom: 18, fontSize: 13, color: T.muted, lineHeight: 1.9 }}>
              <div><span style={{ color: T.muted }}>OwnCloud:</span> {settings?.owncloud_url || <span style={{ color: T.red }}>No configurado</span>}</div>
              <div><span style={{ color: T.muted }}>Carpeta:</span> <span style={{ fontFamily: "monospace", fontSize: 12 }}>{detail.owncloudFolder || "/backups/default"}</span></div>
              pg_dump → gzip → WebDAV upload
            </div>
          }
          endpoint={`/clients/${detail.id}/agent/backup`}
          onClose={() => setModal(null)}
          onSuccess={() => loadAll()}
        />
      )}

      {modal === "settings" && <SettingsModal settings={settings} onSave={setSettings} onClose={() => setModal(null)} onPropagateVersion={propagateVersion} clientCount={clients?.length || 0} />}
      {modal === "ssh" && detail && <SSHTerminal client={detail} onClose={() => setModal(null)} />}
    </div>
  );
}
