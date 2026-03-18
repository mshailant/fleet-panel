import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Terminal, ArrowUp, Database, Pencil, Trash2, Copy, ExternalLink, Globe, RotateCcw } from "lucide-react";
import type { Client } from "@/types";

interface ClientDetailProps {
  detail: Client;
  role: string;
  onSSH: () => void;
  onUpdate: () => void;
  onRollback: () => void;
  onBackup: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const STATUS = {
  online: { label: "Online", dot: "bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]" },
  degraded: { label: "Degradado", dot: "bg-yellow-500" },
  offline: { label: "Offline", dot: "bg-red-500" },
  unknown: { label: "Desconocido", dot: "bg-muted-foreground/50" },
};

const CONTAINER_STATUS: Record<string, string> = {
  running: "text-green-500",
  stopped: "text-red-500",
  restarting: "text-yellow-500",
};

function Gauge({ value, label }: { value: number; label: string }) {
  const r = 27, cx = 35, cy = 35, circ = 2 * Math.PI * r;
  const color = value >= 90 ? "#ef4444" : value >= 70 ? "#eab308" : "hsl(var(--primary))";
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={70} height={70}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeWidth={5} className="text-muted/20" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={5}
          strokeDasharray={circ} strokeDashoffset={circ - (value / 100) * circ}
          strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: "stroke-dashoffset .7s" }} />
        <text x={cx} y={cy + 5} textAnchor="middle" fill="currentColor" fontSize={12} fontWeight="700" fontFamily="monospace" className="fill-foreground">{value}%</text>
      </svg>
      <span className="text-[9px] text-muted-foreground uppercase tracking-widest">{label}</span>
    </div>
  );
}

function UptimeBar({ history = [] }: { history: boolean[] }) {
  const pct = history.length ? Math.round(history.filter(Boolean).length / history.length * 100) : 0;
  return (
    <div>
      <div className="flex gap-0.5 mb-1">
        {history.map((v, i) => (
          <div key={i} className={`flex-1 h-3 rounded-sm ${v ? "bg-green-500/50" : "bg-red-500/40"}`} />
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
        <span>-24h</span>
        <span>{pct}% uptime</span>
        <span>ahora</span>
      </div>
    </div>
  );
}

const TABS = [
  { key: "overview", label: "Resumen" },
  { key: "containers", label: "Contenedores" },
  { key: "logs", label: "Logs" },
  { key: "backups", label: "Backups" },
  { key: "info", label: "Info" },
] as const;

type Tab = typeof TABS[number]["key"];

export function ClientDetail({ detail, role, onSSH, onUpdate, onRollback, onBackup, onEdit, onDelete }: ClientDetailProps) {
  const [tab, setTab] = useState<Tab>("overview");
  const st = STATUS[detail.status as keyof typeof STATUS] || STATUS.unknown;

  return (
    <div className="flex flex-col h-full">
      {/* Orange top accent */}
      <div className="h-0.5 bg-gradient-to-r from-primary via-primary/50 to-transparent flex-shrink-0" />

      <div className="flex-1 overflow-y-auto p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${st.dot}`} />
              <h1 className="text-2xl font-bold tracking-tight">{detail.name}</h1>
              <Badge variant="outline" className="text-xs">{st.label}</Badge>
              <Badge className="text-xs bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">{detail.plan}</Badge>
            </div>
            <p className="text-xs text-muted-foreground font-mono">
              {detail.ip}:{detail.agentPort} · Uptime: {detail.uptime || "—"}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {(role === "admin" || role === "operator") && (
              <Button size="sm" variant="outline" onClick={onSSH} className="gap-1.5 h-8">
                <Terminal className="h-3.5 w-3.5" />SSH
              </Button>
            )}
            {detail.pendingUpdate && role === "admin" && (
              <Button size="sm" variant="outline" onClick={onUpdate} className="gap-1.5 h-8 text-orange-600 border-orange-600/30 hover:bg-orange-600/10">
                <ArrowUp className="h-3.5 w-3.5" />{detail.latestAvailable}
              </Button>
            )}
            {role === "admin" && (
              <Button size="sm" variant="outline" onClick={onRollback} className="gap-1.5 h-8 text-yellow-600 border-yellow-600/30 hover:bg-yellow-600/10">
                <RotateCcw className="h-3.5 w-3.5" />Rollback
              </Button>
            )}
            {role === "admin" && (
              <Button size="sm" variant="outline" onClick={onBackup} className="gap-1.5 h-8 text-green-600 border-green-600/30 hover:bg-green-600/10">
                <Database className="h-3.5 w-3.5" />Backup
              </Button>
            )}
            {role === "admin" && (
              <Button size="sm" variant="outline" onClick={onEdit} className="gap-1.5 h-8">
                <Pencil className="h-3.5 w-3.5" />Editar
              </Button>
            )}
            {role === "admin" && (
              <Button size="sm" variant="destructive" onClick={onDelete} className="h-8 w-8 p-0">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* URL pills */}
        {(detail.urlApp || detail.urlWeb) && (
          <div className="flex gap-2 mb-5 flex-wrap">
            {detail.urlApp && (
              <a href={detail.urlApp} target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-primary/10 border border-primary/25 text-primary hover:bg-primary/20 transition-colors">
                <ExternalLink className="h-3 w-3" />{detail.urlApp}
              </a>
            )}
            {detail.urlWeb && (
              <a href={detail.urlWeb} target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-green-500/10 border border-green-500/25 text-green-600 dark:text-green-400 hover:bg-green-500/20 transition-colors">
                <Globe className="h-3 w-3" />{detail.urlWeb}
              </a>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-border mb-5">
          {TABS.map(({ key, label }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${tab === key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
                }`}>
              {label}{key === "backups" && (detail.backups?.length ?? 0) > 0 ? ` (${detail.backups.length})` : ""}
            </button>
          ))}
        </div>

        {/* ── Overview ── */}
        {tab === "overview" && (
          <div className="space-y-5">
            <div className="flex gap-6 flex-wrap">
              <Gauge value={detail.cpu || 0} label="CPU" />
              <Gauge value={detail.ram || 0} label="RAM" />
              <Gauge value={detail.disk || 0} label="Disco" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2">Disponibilidad · últimas 24h</p>
              <UptimeBar history={detail.history || []} />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {([
                ["Versión", detail.version],
                ["Disponible", detail.latestAvailable],
                ["Uptime", detail.uptime],
                ["Plan", detail.plan],
                ["OwnCloud", detail.owncloudFolder || "—"],
                ["Última sync", detail.lastSeen ? new Date(detail.lastSeen).toLocaleTimeString("es") : "—"],
              ] as [string, string][]).map(([k, v]) => (
                <Card key={k}>
                  <CardContent className="pt-3 pb-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">{k}</p>
                    <p className={`font-mono text-sm font-semibold truncate ${k === "Disponible" && v !== detail.version ? "text-green-500" : "text-foreground"}`}>{v}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* ── Containers ── */}
        {tab === "containers" && (
          <div className="space-y-2">
            {detail.containers?.map(c => (
              <div key={c.name} className="flex items-center justify-between p-3.5 rounded-lg border border-border bg-card hover:bg-secondary/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`h-2 w-2 rounded-full flex-shrink-0 ${c.status === "running" ? "bg-green-500" :
                    c.status === "restarting" ? "bg-yellow-500" : "bg-red-500"
                    }`} />
                  <div>
                    <p className="font-semibold text-sm">{c.name}</p>
                    <p className="font-mono text-xs text-muted-foreground mt-0.5">{c.image}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-xs font-semibold ${CONTAINER_STATUS[c.status] || "text-muted-foreground"}`}>{c.status}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">{c.uptime}</p>
                </div>
              </div>
            ))}
            {!detail.containers?.length && (
              <p className="text-center text-sm text-muted-foreground py-10">Sin datos de contenedores</p>
            )}
          </div>
        )}

        {/* ── Logs ── */}
        {tab === "logs" && (
          <div className="bg-[hsl(var(--background))] dark:bg-[#06080f] border border-border rounded-lg p-4 font-mono text-xs leading-loose min-h-48">
            {detail.logs?.map((l, i) => {
              const line = typeof l === "string" ? l : l.line;
              return (
                <div key={i} className={
                  line.includes("ERROR") || line.includes("FATAL") ? "text-red-500" :
                    line.includes("WARN") ? "text-yellow-500" : "text-muted-foreground"
                }>{line}</div>
              );
            })}
            {!detail.logs?.length && (
              <p className="text-muted-foreground">Sin logs cacheados. Usá SSH para logs en vivo.</p>
            )}
          </div>
        )}

        {/* ── Backups ── */}
        {tab === "backups" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{detail.backups?.length || 0} backups registrados</p>
              {role === "admin" && (
                <Button size="sm" onClick={onBackup} className="h-8 gap-1.5 bg-green-600 hover:bg-green-700 text-white">
                  <Database className="h-3.5 w-3.5" />+ Nuevo Backup
                </Button>
              )}
            </div>
            {detail.backups?.map((b, i) => (
              <div key={i} className="flex items-center justify-between p-3.5 rounded-lg border border-border bg-card">
                <div>
                  <p className="font-mono text-xs font-medium">{b.filename}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{new Date(b.date).toLocaleString("es-AR")} · {b.sizeMb} MB</p>
                </div>
                <Badge variant="outline" className="text-green-600 border-green-600/30">{b.status}</Badge>
              </div>
            ))}
            {!detail.backups?.length && (
              <p className="text-center text-sm text-muted-foreground py-10">Sin backups todavía</p>
            )}
          </div>
        )}

        {/* ── Info ── */}
        {tab === "info" && (
          <div className="space-y-4">
            {/* Agent config */}
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
              <p className="text-[10px] text-primary uppercase tracking-widest font-semibold mb-3">
                Configuración del Agente — copiar al .env del cliente
              </p>
              <div className="space-y-2">
                {([
                  ["CLIENT_ID", detail.id],
                  ["AGENT_TOKEN", detail.agentToken || "⚠ no configurado"],
                  ["PANEL_WS_URL", "wss://panel.monitoreocinexo.com.ar/ws/agent"],
                ] as [string, string][]).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-3 bg-background/50 rounded-lg px-3 py-2.5">
                    <span className="text-[10px] text-muted-foreground font-mono w-28 flex-shrink-0">{k}</span>
                    <span className="font-mono text-xs text-foreground flex-1 break-all">{v}</span>
                    <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] text-primary hover:text-primary"
                      onClick={() => navigator.clipboard.writeText(v)}>
                      <Copy className="h-3 w-3 mr-1" />copiar
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-3 bg-background/50 rounded-lg px-3 py-2.5 font-mono text-[11px] text-muted-foreground leading-loose">
                <p className="mb-1"># .env del servidor del cliente:</p>
                <p>PANEL_WS_URL=wss://panel.monitoreocinexo.com.ar/ws/agent</p>
                <p>CLIENT_ID=<span className="text-primary">{detail.id}</span></p>
                <p>AGENT_TOKEN=<span className="text-primary">{detail.agentToken || "???"}</span></p>
              </div>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-2 gap-3">
              {([
                ["Contacto", detail.contact || "—"],
                ["Servidor", `${detail.ip}:${detail.agentPort}`],
                ["SSH", `${detail.sshUser || "root"}@${detail.ip}:${detail.sshPort || 22} (${detail.sshAuthType})`],
                ["OwnCloud Folder", detail.owncloudFolder || "—"],
              ] as [string, string][]).map(([k, v]) => (
                <Card key={k}>
                  <CardContent className="pt-3 pb-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">{k}</p>
                    <p className="font-mono text-xs text-foreground break-all">{v}</p>
                  </CardContent>
                </Card>
              ))}
              {detail.notes && (
                <Card className="col-span-2">
                  <CardContent className="pt-3 pb-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Notas</p>
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{detail.notes}</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}