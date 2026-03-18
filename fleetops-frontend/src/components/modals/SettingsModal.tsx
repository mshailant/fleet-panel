import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/api/client";
import type { Settings } from "@/types";

interface SettingsModalProps {
  settings: Settings;
  onSave: (s: Settings) => void;
  onClose: () => void;
  onPropagateVersion: (v: string) => Promise<void>;
  clientCount: number;
  inline?: boolean;
}

interface Version {
  id: number;
  version: string;
  notes?: string;
  created_at: string;
}

function FormField({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      {children}
      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SettingsModal({ settings, onSave, onClose, onPropagateVersion, clientCount, inline }: SettingsModalProps) {
  const [f, setF]                     = useState<Settings>({ owncloud_url: "", owncloud_user: "", owncloud_pass: "", ...settings });
  const [newVersion, setNewVersion]    = useState("");
  const [newNotes,   setNewNotes]      = useState("");
  const [propagating, setPropagating]  = useState(false);
  const [propagated,  setPropagated]   = useState(false);
  const [saving,      setSaving]       = useState(false);
  const [versions,    setVersions]     = useState<Version[]>([]);
  const set = (k: keyof Settings) => (v: string) => setF(p => ({ ...p, [k]: v }));

  useEffect(() => { loadVersions(); }, []);

  const loadVersions = async () => {
    try {
      const data = await api<Version[]>("GET", "/versions");
      setVersions(data);
    } catch {}
  };

  const saveSettings = async () => {
    setSaving(true);
    try { await api("PUT", "/settings", f); onSave(f); }
    catch {}
    setSaving(false);
  };

  const addVersion = async () => {
    if (!newVersion.trim()) return;
    try {
      await api("POST", "/versions", { version: newVersion.trim(), notes: newNotes.trim() || undefined });
      setNewVersion(""); setNewNotes("");
      await loadVersions();
    } catch (e: any) { alert(e.message); }
  };

  const removeVersion = async (id: number) => {
    if (!confirm("¿Eliminar esta versión?")) return;
    try { await api("DELETE", `/versions/${id}`); await loadVersions(); } catch {}
  };

  const propagate = async () => {
    if (!newVersion && versions.length === 0) return;
    const v = newVersion || versions[0]?.version;
    if (!v) return;
    setPropagating(true);
    await onPropagateVersion(v);
    setPropagating(false);
    setPropagated(true);
    setTimeout(() => setPropagated(false), 3000);
  };

  const content = (
    <div className="space-y-6">

      {/* ── Versiones disponibles ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Versiones disponibles</CardTitle>
          <p className="text-xs text-muted-foreground">Las versiones cargadas acá aparecen como opciones al configurar un cliente</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add version */}
          <div className="flex gap-2">
            <Input
              value={newVersion}
              onChange={e => setNewVersion(e.target.value)}
              placeholder="v7.3.40"
              className="font-mono w-32"
              onKeyDown={e => e.key === "Enter" && addVersion()}
            />
            <Input
              value={newNotes}
              onChange={e => setNewNotes(e.target.value)}
              placeholder="Notas opcionales…"
              className="flex-1"
            />
            <Button size="sm" onClick={addVersion} disabled={!newVersion.trim()} className="gap-1.5 shrink-0">
              <Plus className="h-3.5 w-3.5" />Agregar
            </Button>
          </div>

          {/* Version list */}
          <div className="space-y-2">
            {versions.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">Sin versiones cargadas</p>
            )}
            {versions.map(v => (
              <div key={v.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-border bg-secondary/30">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="font-mono text-xs">{v.version}</Badge>
                  {v.notes && <span className="text-xs text-muted-foreground">{v.notes}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(v.created_at).toLocaleDateString("es-AR")}
                  </span>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-destructive hover:text-destructive" onClick={() => removeVersion(v.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Propagate */}
          {versions.length > 0 && (
            <div className="flex items-center gap-3 pt-2 border-t border-border">
              <div className="flex-1">
                <p className="text-xs font-medium">Propagar a todos los clientes</p>
                <p className="text-[10px] text-muted-foreground">Marca la última versión como disponible en los {clientCount} clientes</p>
              </div>
              <Button
                size="sm"
                onClick={propagate}
                disabled={propagating}
                className={propagated ? "bg-green-600 hover:bg-green-700" : ""}
              >
                {propagated ? "✓ Propagado" : propagating ? "Propagando…" : `↑ Propagar ${versions[0]?.version}`}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── OwnCloud ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">OwnCloud WebDAV</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FormField label="URL WebDAV base">
            <Input value={f.owncloud_url || ""} onChange={e => set("owncloud_url")(e.target.value)}
              placeholder="https://owncloud.ejemplo.com/remote.php/dav/files/admin/" className="font-mono text-xs" />
          </FormField>
          <FormField label="Usuario">
            <Input value={f.owncloud_user || ""} onChange={e => set("owncloud_user")(e.target.value)} />
          </FormField>
          <FormField label="Contraseña / App Token" hint={settings?.owncloud_pass_set ? "Ya hay una contraseña guardada. Escribí para reemplazar." : ""}>
            <Input type="password" value={f.owncloud_pass || ""} onChange={e => set("owncloud_pass")(e.target.value)} />
          </FormField>
          <div className="bg-muted/50 rounded-md px-3 py-2 text-[11px] text-muted-foreground">
            URL típica: <span className="font-mono text-primary">https://tu-owncloud.com/remote.php/dav/files/USUARIO/</span>
          </div>
          <div className="flex justify-end pt-1">
            <Button size="sm" onClick={saveSettings} disabled={saving}>
              {saving ? "Guardando…" : "Guardar"}
            </Button>
          </div>
        </CardContent>
      </Card>

    </div>
  );

  if (inline) return content;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">Configuración</h2>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={onClose}>✕</Button>
        </div>
        {content}
      </div>
    </div>
  );
}
