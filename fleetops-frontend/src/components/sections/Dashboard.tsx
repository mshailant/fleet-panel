import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Server, Wifi, WifiOff, AlertTriangle, ArrowUp } from "lucide-react";
import type { Client } from "@/types";

interface DashboardProps {
  clients: Client[];
  onSelectServer: (id: string) => void;
}

export function Dashboard({ clients, onSelectServer }: DashboardProps) {
  const online = clients.filter(c => c.status === "online").length;
  const offline = clients.filter(c => c.status === "offline").length;
  const degraded = clients.filter(c => c.status === "degraded").length;
  const updates = clients.filter(c => c.pendingUpdate).length;

  const avgCpu = clients.length ? Math.round(clients.reduce((s, c) => s + (c.cpu || 0), 0) / clients.length) : 0;
  const avgRam = clients.length ? Math.round(clients.reduce((s, c) => s + (c.ram || 0), 0) / clients.length) : 0;
  const avgDisk = clients.length ? Math.round(clients.reduce((s, c) => s + (c.disk || 0), 0) / clients.length) : 0;

  const recent = [...clients].sort((a, b) =>
    new Date(b.lastSeen || 0).getTime() - new Date(a.lastSeen || 0).getTime()
  ).slice(0, 5);

  return (
    <div className="p-6 space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Total</p>
                <p className="text-2xl font-semibold mt-1">{clients.length}</p>
              </div>
              <Server className="h-8 w-8 text-muted-foreground/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Online</p>
                <p className="text-2xl font-semibold mt-1 text-green-500">{online}</p>
              </div>
              <Wifi className="h-8 w-8 text-green-500/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Offline</p>
                <p className="text-2xl font-semibold mt-1 text-red-500">{offline}</p>
              </div>
              <Wifi className="h-8 w-8 text-red-500/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Alertas</p>
                <p className="text-2xl font-semibold mt-1 text-yellow-500">{degraded}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-500/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Updates</p>
                <p className="text-2xl font-semibold mt-1 text-primary">{updates}</p>
              </div>
              <ArrowUp className="h-8 w-8 text-primary/30" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Avg metrics */}
      <div className="grid grid-cols-3 gap-4">
        {[["CPU promedio", avgCpu], ["RAM promedio", avgRam], ["Disco promedio", avgDisk]].map(([label, val]) => (
          <Card key={label as string}>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">{label as string}</p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${val}%`,
                      background: (val as number) >= 85 ? "rgb(239 68 68)" : (val as number) >= 65 ? "rgb(234 179 8)" : "hsl(var(--primary))",
                    }}
                  />
                </div>
                <span className="text-sm font-semibold tabular-nums w-10 text-right">{val}%</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent servers */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Servidores recientes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {recent.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">Sin servidores configurados</p>
          )}
          {recent.map(c => (
            <div
              key={c.id}
              onClick={() => onSelectServer(c.id)}
              className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-secondary/50 cursor-pointer transition-colors"
            >
              <div className={`h-2 w-2 rounded-full flex-shrink-0 ${c.status === "online" ? "bg-green-500" :
                c.status === "degraded" ? "bg-yellow-500" : "bg-red-500"
                }`} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{c.name}</div>
                <div className="text-xs text-muted-foreground font-mono">{c.ip} · {c.version}</div>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>CPU {c.cpu}%</span>
                <span>·</span>
                <span>RAM {c.ram}%</span>
              </div>
              {c.pendingUpdate && (
                <Badge className="text-xs h-5 bg-primary hover:bg-primary/90">↑ {c.latestAvailable}</Badge>
              )}
              <Badge variant="outline" className="text-xs h-5">{c.plan}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
