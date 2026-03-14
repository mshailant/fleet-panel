import { useState } from "react";
import { T, PLANS } from "../../theme";
import { Modal, Field, Sel, Btn } from "../ui";
import { api, API, getToken } from "../../api/client";
import type { Client } from "../../types";

interface ClientFormProps {
  client?: Partial<Client>;
  onSave: (c: Client) => void;
  onClose: () => void;
}

export function ClientForm({ client = {}, onSave, onClose }: ClientFormProps) {
  const [f, setF] = useState({
    name: "", ip: "", agentPort: 9876, agentToken: "",
    sshUser: "root", sshPort: 22, sshAuthType: "key", sshPassword: "",
    urlApp: "", urlWeb: "", plan: "Basic", contact: "", notes: "",
    owncloudFolder: "", version: "v1.0.0", latestAvailable: "",
    ...client,
  });
  const [keyFile, setKeyFile] = useState<File | null>(null);
  const [saving, setSaving]   = useState(false);
  const set = (k: string) => (v: any) => setF(p => ({ ...p, [k]: v }));

  const save = async () => {
    if (!f.name || !f.ip) return;
    setSaving(true);
    try {
      const method = (client as Client).id ? "PUT" : "POST";
      const saved  = await api<Client>(method, (client as Client).id ? `/clients/${(client as Client).id}` : "/clients", f);
      if (keyFile && saved.id) {
        const fd = new FormData();
        fd.append("key", keyFile);
        await fetch(`${API}/clients/${saved.id}/ssh-key`, {
          method: "POST", headers: { Authorization: `Bearer ${getToken()}` }, body: fd,
        });
      }
      onSave(saved);
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  return (
    <Modal title={(client as Client).id ? "Editar Cliente" : "Nuevo Cliente"} sub="Fleet Management" onClose={onClose} wide>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Field label="Nombre" value={f.name} onChange={set("name")} placeholder="Cine Lumière" />
        <Sel label="Plan" value={f.plan} onChange={set("plan")} options={PLANS} />
        <Field label="IP del Servidor" value={f.ip} onChange={set("ip")} placeholder="190.12.34.56" mono />
        <Field label="Puerto del Agente" value={String(f.agentPort)} onChange={v => set("agentPort")(+v)} placeholder="9876" mono />
        <div style={{ gridColumn: "1/-1" }}>
          <Field label="Token del Agente" value={f.agentToken} onChange={set("agentToken")} placeholder="tok-abc123" mono hint="Se genera al crear el cliente en el panel" />
        </div>

        {/* SSH */}
        <div style={{ gridColumn: "1/-1", borderTop: `1px solid ${T.border}`, paddingTop: 16, marginTop: 4 }}>
          <div style={{ fontSize: 10, color: T.orange, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>Acceso SSH</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
            <Field label="Usuario SSH" value={f.sshUser} onChange={set("sshUser")} placeholder="root" />
            <Field label="Puerto SSH" value={String(f.sshPort)} onChange={v => set("sshPort")(+v)} placeholder="22" mono hint="Puede ser 22, 2222, etc." />
            <Sel label="Autenticación" value={f.sshAuthType} onChange={set("sshAuthType")} options={[{ value: "key", label: "Clave SSH" }, { value: "password", label: "Contraseña" }]} />
          </div>
        </div>

        {f.sshAuthType === "password" && (
          <div style={{ gridColumn: "1/-1" }}>
            <Field label="Contraseña SSH" value={f.sshPassword ?? ""} onChange={set("sshPassword")} type="password" hint="Se guarda cifrada (AES-256)" />
          </div>
        )}
        {f.sshAuthType === "key" && (
          <div style={{ gridColumn: "1/-1" }}>
            <label style={{ fontSize: 10, color: T.muted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Clave SSH privada (.pem)</label>
            <input type="file" accept=".pem,.key" onChange={e => setKeyFile(e.target.files?.[0] || null)}
              style={{ fontSize: 12, color: T.muted, fontFamily: "inherit" }} />
          </div>
        )}

        {/* App info */}
        <div style={{ gridColumn: "1/-1", borderTop: `1px solid ${T.border}`, paddingTop: 16, marginTop: 4 }}>
          <div style={{ fontSize: 10, color: T.orange, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>Aplicación</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Field label="URL Aplicación" value={f.urlApp} onChange={set("urlApp")} placeholder="http://190.12.34.56:8080" mono />
            <Field label="URL Web del Cliente" value={f.urlWeb} onChange={set("urlWeb")} placeholder="https://cinelumieres.com.ar" mono />
            <Field label="Contacto" value={f.contact} onChange={set("contact")} placeholder="Nombre · email · tel" />
            <Field label="Carpeta OwnCloud" value={f.owncloudFolder} onChange={set("owncloudFolder")} placeholder="/backups/cinelumieres" mono />
            <Field label="Versión Instalada" value={f.version} onChange={set("version")} mono />
            <Field label="Versión Disponible" value={f.latestAvailable} onChange={set("latestAvailable")} mono />
          </div>
        </div>

        <div style={{ gridColumn: "1/-1" }}>
          <Field label="Notas Internas" value={f.notes} onChange={set("notes")} textarea rows={3} placeholder="Observaciones, horarios, configuraciones especiales…" />
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 24, justifyContent: "flex-end" }}>
        <Btn variant="outline" onClick={onClose}>Cancelar</Btn>
        <Btn onClick={save} disabled={saving || !f.name || !f.ip}>{saving ? "Guardando…" : "Guardar Cliente"}</Btn>
      </div>
    </Modal>
  );
}
