import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus } from "lucide-react";
import type { Client, Role } from "@/types";

interface ServersProps {
  clients: Client[];
  selected: string | null;
  role: Role;
  onSelect: (id: string) => void;
  onAddClient: () => void;
}

export function Servers({ clients, selected, role, onSelect, onAddClient }: ServersProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = clients.filter(c => {
    const matchesFilter = filter === "all" ? true
      : filter === "updates" ? c.pendingUpdate
      : c.status === filter;
    const matchesSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.ip.includes(search);
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="flex h-full">
      {/* List panel */}
      <div className="w-80 flex-shrink-0 border-r border-border flex flex-col">
        {/* Search + filter */}
        <div className="p-3 space-y-2 border-b border-border">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Buscar servidor..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="h-8 text-xs flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="online">Online</SelectItem>
                <SelectItem value="offline">Offline</SelectItem>
                <SelectItem value="degraded">Degradados</SelectItem>
                <SelectItem value="updates">Con updates</SelectItem>
              </SelectContent>
            </Select>
            {role === "admin" && (
              <Button size="sm" className="h-8 px-2" onClick={onAddClient}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 && (
            <div className="text-center text-xs text-muted-foreground py-10">Sin resultados</div>
          )}
          {filtered.map(c => (
            <div
              key={c.id}
              onClick={() => onSelect(c.id)}
              className={`p-3 rounded-lg cursor-pointer transition-colors border ${
                selected === c.id
                  ? "bg-primary/10 border-primary/30"
                  : "border-transparent hover:bg-secondary/50 hover:border-border"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div className={`h-2 w-2 rounded-full flex-shrink-0 ${
                    c.status === "online" ? "bg-green-500 shadow-[0_0_4px_rgba(34,197,94,0.6)]" :
                    c.status === "degraded" ? "bg-yellow-500" : "bg-red-500"
                  }`} />
                  <span className="text-sm font-medium truncate max-w-[140px]">{c.name}</span>
                </div>
                <div className="flex gap-1">
                  {c.pendingUpdate && <Badge className="text-[10px] h-4 px-1 bg-primary hover:bg-primary/90">UPD</Badge>}
                  <Badge variant="outline" className="text-[10px] h-4 px-1">{c.plan}</Badge>
                </div>
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground font-mono mb-2">
                <span>{c.ip}</span>
                <span>{c.version}</span>
              </div>
              {c.status !== "offline" && (
                <div className="space-y-1">
                  {[["CPU", c.cpu], ["RAM", c.ram], ["Disco", c.disk]].map(([l, v]) => (
                    <div key={l as string} className="flex items-center gap-1.5">
                      <span className="text-[9px] text-muted-foreground w-8 uppercase">{l as string}</span>
                      <div className="flex-1 h-1 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${v}%`,
                            background: (v as number) >= 85 ? "rgb(239 68 68)" : (v as number) >= 65 ? "rgb(234 179 8)" : "hsl(var(--primary))",
                          }}
                        />
                      </div>
                      <span className="text-[9px] text-muted-foreground tabular-nums w-6 text-right">{v}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Detail panel */}
      <div className="flex-1 overflow-hidden">
        {/* ClientDetail se renderiza acá desde App.tsx */}
      </div>
    </div>
  );
}
