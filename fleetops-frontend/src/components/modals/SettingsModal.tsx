import { useState } from "react";
import { T } from "../../theme";
import { Modal, Field, Btn } from "../ui";
import { api } from "../../api/client";
import type { Settings } from "../../types";

interface SettingsModalProps {
  settings: Settings;
  onSave: (s: Settings) => void;
  onClose: () => void;
  onPropagateVersion: (v: string) => Promise<void>;
  clientCount: number;
}

export function SettingsModal({ settings, onSave, onClose, onPropagateVersion, clientCount }: SettingsModalProps) {
  const [f, setF]                   = useState<Settings>({ owncloud_url: "", owncloud_user: "", owncloud_pass: "", ...settings });
  const [newVersion, setNewVersion]  = useState("");
  const [propagating, setPropagating] = useState(false);
  const [propagated, setPropagated]   = useState(false);
  const set = (k: keyof Settings) => (v: string) => setF(p => ({ ...p, [k]: v }));

  const save = async () => { await api("PUT", "/settings", f); onSave(f); onClose(); };

  const propagate = async () => {
    if (!newVersion) return;
    setPropagating(true);
    await onPropagateVersion(newVersion);
    setPropagating(false);
    setPropagated(true);
    setTimeout(() => setPropagated(false), 3000);
  };

  return (
    <Modal title="Configuración" sub="Sistema · Global" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

        {/* Global version release */}
        <div style={{ background: "rgba(249,115,22,0.05)", border: "1px solid rgba(249,115,22,0.2)", borderRadius: 12, padding: 18 }}>
          <div style={{ fontSize: 10, color: T.orange, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>
            Nueva versión disponible — propagar a todos los clientes
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
            <div style={{ flex: 1 }}>
              <Field label="Versión" value={newVersion} onChange={setNewVersion}
                placeholder="v7.3.40" mono
                hint={`Se va a marcar como disponible en los ${clientCount} clientes`} />
            </div>
            <Btn onClick={propagate} disabled={!newVersion || propagating}
              style={{ background: propagated ? T.green : T.orange, borderColor: propagated ? T.green : T.orange, marginBottom: 20 }}>
              {propagated ? "✓ Propagado" : propagating ? "Propagando…" : "↑ Propagar a todos"}
            </Btn>
          </div>
          <div style={{ fontSize: 11, color: T.muted, marginTop: 4 }}>
            Esto actualiza <strong style={{ color: T.text }}>"Versión disponible"</strong> en todos los clientes.
            El botón de update aparece automáticamente en el próximo ciclo de métricas.
          </div>
        </div>

        {/* OwnCloud */}
        <div>
          <div style={{ fontSize: 10, color: T.orange, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>OwnCloud WebDAV</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Field label="URL WebDAV base" value={f.owncloud_url || ""} onChange={set("owncloud_url")} placeholder="https://owncloud.ejemplo.com/remote.php/dav/files/admin/" mono />
            <Field label="Usuario" value={f.owncloud_user || ""} onChange={set("owncloud_user")} />
            <Field label="Contraseña / App Token" value={f.owncloud_pass || ""} onChange={set("owncloud_pass")} type="password"
              hint={settings?.owncloud_pass_set ? "Ya hay una contraseña guardada. Escribí para reemplazar." : ""} />
            <div style={{ background: "rgba(249,115,22,0.06)", border: "1px solid rgba(249,115,22,0.15)", borderRadius: 8, padding: 12, fontSize: 11, color: T.muted, lineHeight: 1.8 }}>
              URL típica: <span style={{ fontFamily: "monospace", color: T.orange }}>https://tu-owncloud.com/remote.php/dav/files/USUARIO/</span>
            </div>
          </div>
        </div>

      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 24, justifyContent: "flex-end" }}>
        <Btn variant="outline" onClick={onClose}>Cancelar</Btn>
        <Btn onClick={save}>Guardar</Btn>
      </div>
    </Modal>
  );
}
