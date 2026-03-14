import { useState } from "react";
import { T, SC, CC } from "../../theme";
import { Dot, Chip, Gauge, UptimeBar, Btn } from "../ui";
import type { Client } from "../../types";

interface ClientDetailProps {
  detail: Client;
  onSSH: () => void;
  onUpdate: () => void;
  onBackup: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ClientDetail({ detail, onSSH, onUpdate, onBackup, onEdit, onDelete }: ClientDetailProps) {
  const [tab, setTab] = useState("overview");

  const TABS = [
    ["overview",    "Resumen"      ],
    ["containers",  "Contenedores" ],
    ["logs",        "Logs"         ],
    ["backups",     "Backups"      ],
    ["info",        "Info"         ],
  ] as const;

  return (
    <main style={{ flex: 1, overflowY: "auto", animation: "fadeIn .2s ease" }}>
      <div style={{ height: 3, background: `linear-gradient(90deg, ${T.orange}, #ff9a50, transparent)` }} />
      <div style={{ padding: "20px 28px" }}>

        {/* ── Header ── */}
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
            <Btn small variant="ghost" onClick={onSSH}>⌨ SSH</Btn>
            {detail.pendingUpdate && <Btn small onClick={onUpdate}>↑ {detail.latestAvailable}</Btn>}
            <Btn small style={{ background: T.green, borderColor: T.green, color: "#fff" }} onClick={onBackup}>↓ Backup</Btn>
            <Btn small variant="ghost" onClick={onEdit}>✎ Editar</Btn>
            <Btn small variant="danger" onClick={onDelete}>✕</Btn>
          </div>
        </div>

        {/* ── URL pills ── */}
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

        {/* ── Tabs ── */}
        <div style={{ display: "flex", borderBottom: `1px solid ${T.border}`, marginBottom: 22 }}>
          {TABS.map(([k, l]) => (
            <button key={k} className="tab-btn" onClick={() => setTab(k)} style={{
              padding: "9px 18px", background: "none", border: "none",
              borderBottom: `2px solid ${tab === k ? T.orange : "transparent"}`,
              color: tab === k ? T.text : T.muted,
              cursor: "pointer", fontFamily: "inherit", fontWeight: 700,
              fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", transition: "color .2s",
            }}>
              {l}{k === "backups" && (detail.backups?.length ?? 0) > 0 ? ` (${detail.backups.length})` : ""}
            </button>
          ))}
        </div>

        {/* ── Overview ── */}
        {tab === "overview" && (
          <div style={{ animation: "fadeIn .2s" }}>
            <div style={{ display: "flex", gap: 24, marginBottom: 24, flexWrap: "wrap" }}>
              <Gauge value={detail.cpu || 0} label="CPU" />
              <Gauge value={detail.ram || 0} label="RAM" />
              <Gauge value={detail.disk || 0} label="Disco" />
            </div>
            <div style={{ marginBottom: 22 }}>
              <div style={{ fontSize: 9, color: T.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>Disponibilidad · últimas 24h</div>
              <UptimeBar history={detail.history || []} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(155px,1fr))", gap: 10 }}>
              {([
                ["Versión",    detail.version],
                ["Disponible", detail.latestAvailable],
                ["Uptime",     detail.uptime],
                ["Plan",       detail.plan],
                ["OwnCloud",   detail.owncloudFolder || "—"],
                ["Última sync", detail.lastSeen ? new Date(detail.lastSeen).toLocaleTimeString("es") : "—"],
              ] as [string, string][]).map(([k, v]) => (
                <div key={k} style={{ padding: "13px 15px", borderRadius: 10, background: "rgba(255,255,255,0.025)", border: `1px solid ${T.border}` }}>
                  <div style={{ fontSize: 9, color: T.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 5 }}>{k}</div>
                  <div style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: k === "Disponible" && v !== detail.version ? T.green : T.text, wordBreak: "break-all" }}>{v}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Containers ── */}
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

        {/* ── Logs ── */}
        {tab === "logs" && (
          <div style={{ animation: "fadeIn .2s", background: "#06080f", borderRadius: 10, padding: "14px 18px", fontFamily: "'Fira Code', monospace", fontSize: 12, lineHeight: 1.9, border: `1px solid ${T.border}`, minHeight: 200 }}>
            {detail.logs?.map((l, i) => {
              const line = typeof l === "string" ? l : l.line;
              return <div key={i} style={{ color: line.includes("ERROR") || line.includes("FATAL") ? T.red : line.includes("WARN") ? T.yellow : T.muted }}>{line}</div>;
            })}
            {!detail.logs?.length && <div style={{ color: T.muted }}>Sin logs cacheados. Usá el botón SSH → logs en vivo.</div>}
          </div>
        )}

        {/* ── Backups ── */}
        {tab === "backups" && (
          <div style={{ animation: "fadeIn .2s" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <span style={{ fontSize: 13, color: T.muted }}>{detail.backups?.length || 0} backups registrados</span>
              <Btn small style={{ background: T.green, borderColor: T.green, color: "#fff" }} onClick={onBackup}>+ Nuevo Backup</Btn>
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

        {/* ── Info ── */}
        {tab === "info" && (
          <div style={{ animation: "fadeIn .2s", display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Agent config box */}
            <div style={{ background: "rgba(249,115,22,0.05)", border: `1px solid rgba(249,115,22,0.2)`, borderRadius: 12, padding: 18 }}>
              <div style={{ fontSize: 10, color: T.orange, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 14 }}>
                Configuración del Agente — copiar al .env del cliente
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {([
                  ["CLIENT_ID",    detail.id],
                  ["AGENT_TOKEN",  detail.agentToken || "⚠ no configurado — editá el cliente"],
                  ["PANEL_WS_URL", "wss://panel.monitoreocinexo.com.ar/ws/agent"],
                ] as [string, string][]).map(([k, v]) => (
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
                <div>PANEL_WS_URL=wss://panel.monitoreocinexo.com.ar/ws/agent</div>
                <div>CLIENT_ID=<span style={{ color: T.orange }}>{detail.id}</span></div>
                <div>AGENT_TOKEN=<span style={{ color: T.orange }}>{detail.agentToken || "???"}</span></div>
              </div>
            </div>

            {/* Info grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {([
                ["Contacto",       detail.contact || "—"],
                ["Servidor",       `${detail.ip}:${detail.agentPort}`],
                ["SSH",            `${detail.sshUser || "root"}@${detail.ip}:${detail.sshPort || 22} (${detail.sshAuthType})`],
                ["OwnCloud Folder", detail.owncloudFolder || "—"],
              ] as [string, string][]).map(([k, v]) => (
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
  );
}
