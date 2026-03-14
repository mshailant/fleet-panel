import { T, SC } from "../../theme";
import { Dot, Chip, MiniBar } from "../ui";
import type { Client } from "../../types";

interface SidebarProps {
  clients: Client[];
  selected: string | null;
  filter: string;
  onSelect: (id: string) => void;
  onFilterChange: (f: string) => void;
}

export function Sidebar({ clients, selected, filter, onSelect, onFilterChange }: SidebarProps) {
  const FILTERS = [
    { key: "all",      label: "Todos"    },
    { key: "online",   label: "Online"   },
    { key: "offline",  label: "Offline"  },
    { key: "updates",  label: "Updates"  },
  ];

  return (
    <aside style={{
      width: 220, borderRight: `1px solid ${T.border}`,
      display: "flex", flexDirection: "column", flexShrink: 0,
      background: "rgba(255,255,255,0.01)",
    }}>
      {/* Filter tabs */}
      <div style={{ display: "flex", borderBottom: `1px solid ${T.border}`, flexShrink: 0 }}>
        {FILTERS.map(({ key, label }) => (
          <button key={key} onClick={() => onFilterChange(key)} style={{
            flex: 1, padding: "9px 0", background: "none",
            border: "none", borderBottom: `2px solid ${filter === key ? T.orange : "transparent"}`,
            color: filter === key ? T.text : T.muted,
            cursor: "pointer", fontFamily: "inherit", fontWeight: 700,
            fontSize: 9, textTransform: "uppercase", letterSpacing: "0.06em", transition: "color .2s",
          }}>{label}</button>
        ))}
      </div>

      {/* Client list */}
      <div style={{ flex: 1, overflowY: "auto", padding: "10px 8px" }}>
        {clients.map((c, i) => {
          const active = c.id === selected;
          return (
            <div key={c.id} className="rh" onClick={() => onSelect(c.id)}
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
                  {([["CPU", c.cpu], ["RAM", c.ram], ["Disk", c.disk]] as [string, number][]).map(([l, v]) => (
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
  );
}
