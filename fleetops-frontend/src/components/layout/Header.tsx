import { T } from "../../theme";
import { Btn } from "../ui";

interface HeaderProps {
  username: string;
  counts: { online: number; degraded: number; offline: number; updates: number };
  onSync: () => void;
  onSettings: () => void;
  onAddClient: () => void;
  onUsers: () => void;
  onLogout: () => void;
  clientCount: number;
  role: string;
}

export function Header({ username, counts, onSync, onSettings, onAddClient, onUsers, onLogout, clientCount, role }: HeaderProps) {
  return (
    <header style={{
      height: 54, borderBottom: `1px solid ${T.border}`,
      display: "flex", alignItems: "center", padding: "0 20px", gap: 16,
      background: T.bgCard, flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginRight: 8 }}>
        <div style={{ width: 30, height: 30, borderRadius: 7, background: `linear-gradient(135deg, ${T.orange}, #ff9a50)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>⬡</div>
        <div>
          <div style={{ fontWeight: 900, fontSize: 15, letterSpacing: "-.03em", color: T.text, lineHeight: 1 }}>
            cine<span style={{ color: T.orange }}>x</span>o
            <span style={{ fontWeight: 400, fontSize: 11, color: T.muted, marginLeft: 6 }}>fleet</span>
          </div>
          <div style={{ fontSize: 8, color: T.muted, letterSpacing: "0.12em" }}>PANEL DE CONTROL</div>
        </div>
      </div>

      {/* Client count */}
      <div style={{ fontSize: 11, color: T.muted, fontFamily: "monospace" }}>
        {clientCount} clientes ·
      </div>

      {/* Status counts */}
      {[
        { label: "todo", val: clientCount, color: T.muted },
        { label: "online", val: counts.online, color: T.green },
        { label: "warn", val: counts.degraded, color: T.yellow },
        { label: "off", val: counts.offline, color: T.red },
        { label: "updates", val: counts.updates, color: T.orange },
      ].map(({ label, val, color }) => (
        <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 32 }}>
          <span style={{ fontFamily: "monospace", fontWeight: 700, fontSize: 16, color, lineHeight: 1 }}>{val}</span>
          <span style={{ fontSize: 8, color: T.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</span>
        </div>
      ))}

      <div style={{ flex: 1 }} />

      {/* Actions */}
      <Btn small variant="ghost" onClick={onSync}>↺ Sync</Btn>
      <Btn small variant="ghost" onClick={onSettings}>⚙ Config</Btn>
      {role === 'admin' && <Btn small variant="ghost" onClick={onUsers}>👥 Usuarios</Btn>}
      {role === 'admin' && <Btn small onClick={onAddClient}>+ Cliente</Btn>}
      <button onClick={onLogout} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>
        {username} · Salir
      </button>
    </header>
  );
}
