import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { API, getToken, api } from "@/api/client";

interface StreamModalProps {
  title: string;
  sub?: string;
  confirmContent: React.ReactNode;
  endpoint: string;
  method?: string;
  body?: Record<string, any>;
  onClose: () => void;
  onSuccess?: () => void;
  accentColor?: string;
  showVersionSelect?: boolean;   // ← muestra select de versiones
  currentVersion?: string;    // ← versión instalada actualmente
}

interface Version { id: number; version: string; notes?: string; }

export function StreamModal({
  title, sub, confirmContent, endpoint, method = "POST",
  body = {}, onClose, onSuccess, accentColor,
  showVersionSelect, currentVersion,
}: StreamModalProps) {
  const [step, setStep] = useState<"confirm" | "running" | "done">("confirm");
  const [log, setLog] = useState<Array<{ text: string; type: string }>>([]);
  const [prog, setProg] = useState(0);
  const [versions, setVersions] = useState<Version[]>([]);
  const [selectedV, setSelectedV] = useState(body.version || "");
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showVersionSelect) {
      api<Version[]>("GET", "/versions").then(setVersions).catch(() => { });
    }
  }, [showVersionSelect]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log]);

  const run = async () => {
    setStep("running");
    const finalBody = showVersionSelect ? { ...body, version: selectedV } : body;
    try {
      const r = await fetch(`${API}${endpoint}`, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify(finalBody),
      });
      const reader = r.body!.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop()!;
        for (const part of parts) {
          if (!part.startsWith("data:")) continue;
          const msg = JSON.parse(part.slice(5).trim());
          setLog(l => [...l, { text: msg.data, type: msg.type }]);
          setProg(p => Math.min(p + 8, msg.type === "done" ? 100 : 92));
          if (msg.type === "done") { setStep("done"); onSuccess?.(); }
          if (msg.type === "error") setStep("done");
        }
      }
    } catch (e: any) {
      setLog(l => [...l, { text: `✗ ${e.message}`, type: "error" }]);
      setStep("done");
    }
  };

  const accentClass = accentColor === "green" ? "bg-green-600 hover:bg-green-700" : "bg-primary hover:bg-primary/90";

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          {sub && <p className="text-[10px] text-primary uppercase tracking-widest font-semibold">{sub}</p>}
          <DialogTitle className="text-lg">{title}</DialogTitle>
        </DialogHeader>

        {/* ── Confirm step ── */}
        {step === "confirm" && (
          <div className="space-y-4">
            {confirmContent}

            {/* Version select */}
            {showVersionSelect && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Versión a instalar</p>
                <Select value={selectedV} onValueChange={setSelectedV}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar versión…" />
                  </SelectTrigger>
                  <SelectContent>
                    {versions.map(v => (
                      <SelectItem key={v.id} value={v.version}>
                        <span className="font-mono">{v.version}</span>
                        {v.version === currentVersion && (
                          <span className="ml-2 text-[10px] text-muted-foreground">(instalada)</span>
                        )}
                        {v.notes && <span className="ml-2 text-[10px] text-muted-foreground">{v.notes}</span>}
                      </SelectItem>
                    ))}
                    {versions.length === 0 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">Sin versiones cargadas</div>
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex gap-3 justify-end pt-2">
              <Button variant="outline" onClick={onClose}>Cancelar</Button>
              <Button
                className={accentClass}
                onClick={run}
                disabled={showVersionSelect && !selectedV}
              >
                Confirmar
              </Button>
            </div>
          </div>
        )}

        {/* ── Running / Done step ── */}
        {(step === "running" || step === "done") && (
          <div className="space-y-3">
            {step === "running" && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Progreso</span>
                  <span className="font-mono">{prog}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${accentColor === "green" ? "bg-green-500" : "bg-primary"}`}
                    style={{ width: `${prog}%` }}
                  />
                </div>
              </div>
            )}

            <div
              ref={logRef}
              className="bg-background border border-border rounded-lg p-4 font-mono text-xs leading-loose min-h-48 max-h-72 overflow-y-auto"
            >
              {log.map((l, i) => (
                <div key={i} className={
                  l.type === "done" ? "text-green-500" :
                    l.type === "error" ? "text-destructive" :
                      l.text?.startsWith("$") ? "text-primary" :
                        l.text?.startsWith("✓") ? "text-green-500" :
                          l.text?.startsWith("⚠") ? "text-yellow-500" :
                            "text-muted-foreground"
                }>{l.text}</div>
              ))}
              {step === "running" && (
                <span className="text-primary animate-pulse">█</span>
              )}
            </div>

            {step === "done" && (
              <div className="flex justify-end">
                <Button className={accentClass} onClick={onClose}>Cerrar</Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
