import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Copy, RefreshCw } from "lucide-react";
import { api, API, getToken } from "@/api/client";
import type { Client } from "@/types";

interface Company { id: string; name: string; code: string; }

interface ClientFormProps {
  client?: Partial<Client>;
  onSave: (c: Client) => void;
  onClose: () => void;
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

function generateToken(): string {
  return "tok-" + Math.random().toString(36).slice(2, 10) + "-" + Math.random().toString(36).slice(2, 6);
}

function NewCompanyForm({ onCreated, onCancel }: { onCreated: (c: Company) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!name || !code) { setError("Nombre y código son requeridos"); return; }
    setSaving(true); setError("");
    try {
      const company = await api<Company>("POST", "/companies", { name, code: code.toUpperCase() });
      onCreated(company);
    } catch (e: any) { setError(e.message); }
    setSaving(false);
  };

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-3">
      <p className="text-xs font-semibold text-primary uppercase tracking-widest">Nueva empresa</p>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Nombre de la empresa">
          <Input value={name} onChange={e => setName(e.target.value)} placeholder="Cinexo S.A." autoFocus />
        </FormField>
        <FormField label="Código" hint="Ej: CIN001 — único por empresa">
          <Input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="CIN001" className="font-mono" />
        </FormField>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex gap-2 justify-end">
        <Button variant="outline" size="sm" onClick={onCancel}>Cancelar</Button>
        <Button size="sm" onClick={save} disabled={saving || !name || !code}>
          {saving ? "Creando…" : "Crear empresa"}
        </Button>
      </div>
    </div>
  );
}

export function ClientForm({ client = {}, onSave, onClose }: ClientFormProps) {
  const isEdit = !!(client as Client).id;

  const [f, setF] = useState({
    name: "", code: "", ip: "", agentPort: 9876, agentToken: generateToken(),
    sshUser: "", sshPort: 22, sshAuthType: "key", sshPassword: "",
    urlApp: "", urlWeb: "", contact: "", notes: "",
    owncloudFolder: "", latestAvailable: "", appContainer: "",
    companyId: "",
    ...client,
  });
  const [keyFile, setKeyFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [versions, setVersions] = useState<{ id: number; version: string }[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [showNewCo, setShowNewCo] = useState(false);
  const set = (k: string) => (v: any) => setF(p => ({ ...p, [k]: v }));

  useEffect(() => {
    api<{ id: number; version: string }[]>("GET", "/versions").then(setVersions).catch(() => { });
    api<Company[]>("GET", "/companies").then(setCompanies).catch(() => { });
  }, []);

  const save = async () => {
    if (!f.name || !f.ip) { setError("Complejo e IP son requeridos"); return; }
    setSaving(true); setError("");
    try {
      const method = isEdit ? "PUT" : "POST";
      const saved = await api<Client>(method, isEdit ? `/clients/${(client as Client).id}` : "/clients", f);
      if (keyFile && saved.id) {
        const fd = new FormData();
        fd.append("key", keyFile);
        await fetch(`${API}/clients/${saved.id}/ssh-key`, {
          method: "POST", headers: { Authorization: `Bearer ${getToken()}` }, body: fd,
        });
      }
      onSave(saved);
    } catch (e: any) { setError(e.message); }
    setSaving(false);
  };

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar Complejo" : "Nuevo Complejo"}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-1 space-y-5 py-2">

          {/* Empresa */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest">Empresa</p>
            {!showNewCo ? (
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <FormField label="Empresa">
                    <Select value={f.companyId} onValueChange={set("companyId")}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar empresa…" />
                      </SelectTrigger>
                      <SelectContent>
                        {companies.map(c => (
                          <SelectItem key={c.id} value={c.id}>
                            <span className="font-mono text-xs text-muted-foreground mr-2">{c.code}</span>
                            {c.name}
                          </SelectItem>
                        ))}
                        {companies.length === 0 && (
                          <div className="px-3 py-2 text-xs text-muted-foreground">Sin empresas creadas</div>
                        )}
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>
                <Button variant="outline" size="sm" className="h-9 gap-1.5 shrink-0" onClick={() => setShowNewCo(true)}>
                  <Plus className="h-3.5 w-3.5" />Nueva empresa
                </Button>
              </div>
            ) : (
              <NewCompanyForm
                onCreated={c => {
                  setCompanies(cs => [...cs, c]);
                  set("companyId")(c.id);
                  setShowNewCo(false);
                }}
                onCancel={() => setShowNewCo(false)}
              />
            )}
          </div>

          <Separator />

          {/* Complejo */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest">Complejo</p>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Nombre del complejo">
                <Input value={f.name} onChange={e => set("name")(e.target.value)} placeholder="San Jorge" />
              </FormField>
              <FormField label="Código del complejo" hint="Ej: SJ001 — único por complejo">
                <Input value={f.code || ""} onChange={e => set("code")(e.target.value.toUpperCase())} placeholder="SJ001" className="font-mono" />
              </FormField>
              <FormField label="IP del Servidor">
                <Input value={f.ip} onChange={e => set("ip")(e.target.value)} placeholder="190.12.34.56" className="font-mono" />
              </FormField>
              <FormField label="Token del Agente" hint="Se copia al .env del agente en el servidor">
                <div className="flex gap-2">
                  <Input value={f.agentToken} readOnly className="font-mono text-xs flex-1 bg-muted/50" />
                  <Button variant="outline" size="sm" className="h-9 px-2 shrink-0"
                    onClick={() => navigator.clipboard.writeText(f.agentToken)}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  {!isEdit && (
                    <Button variant="outline" size="sm" className="h-9 px-2 shrink-0"
                      onClick={() => set("agentToken")(generateToken())}>
                      <RefreshCw className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </FormField>
            </div>
          </div>

          <Separator />

          {/* SSH */}
          <div>
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">Acceso SSH</p>
            <div className="grid grid-cols-3 gap-4">
              <FormField label="Usuario SSH">
                <Input value={f.sshUser} onChange={e => set("sshUser")(e.target.value)} placeholder="root" />
              </FormField>
              <FormField label="Puerto SSH" hint="Puede ser 22, 2222, etc.">
                <Input value={String(f.sshPort)} onChange={e => set("sshPort")(+e.target.value)} placeholder="22" className="font-mono" />
              </FormField>
              <FormField label="Autenticación">
                <Select value={f.sshAuthType} onValueChange={set("sshAuthType")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="key">Clave SSH</SelectItem>
                    <SelectItem value="password">Contraseña</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            </div>
            <div className="mt-4">
              {f.sshAuthType === "password" ? (
                <FormField label="Contraseña SSH" hint="Se guarda cifrada (AES-256)">
                  <Input type="password" value={(f as any).sshPassword ?? ""} onChange={e => set("sshPassword")(e.target.value)} />
                </FormField>
              ) : (
                <FormField label="Clave SSH privada (.pem)">
                  <Input type="file" accept=".pem,.key" onChange={e => setKeyFile(e.target.files?.[0] || null)} className="cursor-pointer" />
                </FormField>
              )}
            </div>
          </div>

          <Separator />

          {/* App */}
          <div>
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">Aplicación</p>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="URL Aplicación">
                <Input value={f.urlApp} onChange={e => set("urlApp")(e.target.value)} placeholder="http://190.12.34.56:8080" className="font-mono" />
              </FormField>
              <FormField label="URL Web del Cliente">
                <Input value={f.urlWeb} onChange={e => set("urlWeb")(e.target.value)} placeholder="https://cinelumieres.com.ar" className="font-mono" />
              </FormField>
              <FormField label="Contenedor de la App" hint="Nombre del contenedor Docker a monitorear">
                <Input value={f.appContainer} onChange={e => set("appContainer")(e.target.value)} placeholder="cinexoplatform" className="font-mono" />
              </FormField>
              <FormField label="Versión disponible" hint={versions.length === 0 ? "Cargá versiones en Configuración primero" : `${versions.length} versiones disponibles`}>
                <Select value={f.latestAvailable} onValueChange={set("latestAvailable")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar versión…" />
                  </SelectTrigger>
                  <SelectContent>
                    {versions.map(v => (
                      <SelectItem key={v.id} value={v.version}>{v.version}</SelectItem>
                    ))}
                    {versions.length === 0 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">Sin versiones cargadas</div>
                    )}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Contacto">
                <Input value={f.contact} onChange={e => set("contact")(e.target.value)} placeholder="Nombre · email · tel" />
              </FormField>
              <FormField label="Carpeta OwnCloud">
                <Input value={f.owncloudFolder} onChange={e => set("owncloudFolder")(e.target.value)} placeholder="/backups/cinelumieres" className="font-mono" />
              </FormField>
            </div>
          </div>

          <FormField label="Notas Internas">
            <textarea
              value={f.notes}
              onChange={e => set("notes")(e.target.value)}
              placeholder="Observaciones, horarios, configuraciones especiales…"
              rows={3}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </FormField>

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">{error}</div>
          )}
        </div>

        <DialogFooter className="border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} disabled={saving || !f.name || !f.ip}>
            {saving ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear Complejo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}