import { useState, useEffect, useCallback } from "react";
import { T, GLOBAL_STYLES, SC } from "./theme";
import { api, getToken } from "./api/client";
import { Login }        from "./components/clients/Login";
import { ClientForm }   from "./components/clients/ClientForm";
import { ClientDetail } from "./components/clients/ClientDetail";
import { Header }       from "./components/layout/Header";
import { Sidebar }      from "./components/layout/Sidebar";
import { SSHTerminal }  from "./components/terminal/SSHTerminal";
import { StreamModal }  from "./components/modals/StreamModal";
import { SettingsModal } from "./components/modals/SettingsModal";
import type { Client, Settings } from "./types";

type Modal = "add" | "edit" | "update" | "backup" | "settings" | "ssh" | null;

export default function FleetOps() {
  const [authed,   setAuthed]   = useState(!!getToken());
  const [username, setUsername] = useState("");
  const [clients,  setClients]  = useState<Client[] | null>(null);
  const [settings, setSettings] = useState<Settings>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [filter,   setFilter]   = useState("all");
  const [modal,    setModal]    = useState<Modal>(null);

  const loadAll = useCallback(async () => {
    if (!getToken()) return;
    try {
      const [cs, st] = await Promise.all([
        api<Client[]>("GET", "/clients"),
        api<Settings>("GET", "/settings"),
      ]);
      setClients(cs);
      setSettings(st);
    } catch (e: any) {
      if (e.message.includes("401")) { localStorage.removeItem("fleet_token"); setAuthed(false); }
    }
  }, []);

  useEffect(() => { if (authed) loadAll(); }, [authed, loadAll]);

  // Auto-refresh every 30s
  useEffect(() => {
    if (!authed) return;
    const t = setInterval(loadAll, 30_000);
    return () => clearInterval(t);
  }, [authed, loadAll]);

  const propagateVersion = async (newVersion: string) => {
    if (!newVersion || !clients?.length) return;
    await Promise.all(clients.map(c => api("PUT", `/clients/${c.id}`, { latestAvailable: newVersion })));
    await loadAll();
  };

  const deleteClient = async (id: string) => {
    if (!confirm("¿Eliminar este cliente?")) return;
    await api("DELETE", `/clients/${id}`);
    setClients(cs => cs!.filter(c => c.id !== id));
    if (selected === id) setSelected(null);
  };

  const logout = () => { localStorage.removeItem("fleet_token"); setAuthed(false); };

  const detail   = selected ? clients?.find(c => c.id === selected) ?? null : null;
  const counts   = clients
    ? {
        online:   clients.filter(c => c.status === "online").length,
        degraded: clients.filter(c => c.status === "degraded").length,
        offline:  clients.filter(c => c.status === "offline").length,
        updates:  clients.filter(c => c.pendingUpdate).length,
      }
    : { online: 0, degraded: 0, offline: 0, updates: 0 };

  const filtered = (clients || []).filter(c =>
    filter === "all" ? true : filter === "updates" ? c.pendingUpdate : c.status === filter
  );

  if (!authed) return <Login onLogin={u => { setAuthed(true); setUsername(u); }} />;

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: "'Syne', sans-serif", color: T.text, display: "flex", flexDirection: "column" }}>
      <style>{GLOBAL_STYLES}</style>

      <Header
        username={username}
        counts={counts}
        clientCount={clients?.length ?? 0}
        onSync={loadAll}
        onSettings={() => setModal("settings")}
        onAddClient={() => setModal("add")}
        onLogout={logout}
      />

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        <Sidebar
          clients={filtered}
          selected={selected}
          filter={filter}
          onSelect={id => { setSelected(id); }}
          onFilterChange={setFilter}
        />

        {detail ? (
          <ClientDetail
            detail={detail}
            onSSH={() => setModal("ssh")}
            onUpdate={() => setModal("update")}
            onBackup={() => setModal("backup")}
            onEdit={() => setModal("edit")}
            onDelete={() => deleteClient(detail.id)}
          />
        ) : (
          <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 14 }}>
            <div style={{ fontSize: 52, opacity: 0.15 }}>⬡</div>
            <div style={{ fontSize: 13, color: T.muted, fontFamily: "monospace" }}>Seleccioná un cliente para ver el detalle</div>
          </main>
        )}
      </div>

      {/* ── Modals ── */}
      {modal === "add" && (
        <ClientForm
          onSave={c => { setClients(cs => [...(cs || []), c]); setSelected(c.id); setModal(null); }}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "edit" && detail && (
        <ClientForm
          client={detail}
          onSave={c => { setClients(cs => cs!.map(x => x.id === c.id ? c : x)); setModal(null); }}
          onClose={() => setModal(null)}
        />
      )}

      {modal === "update" && detail && (
        <StreamModal
          title={`Actualizar · ${detail.name}`} sub="Docker Update"
          accentColor={T.orange}
          confirmContent={
            <div style={{ background: "rgba(249,115,22,0.06)", border: "1px solid rgba(249,115,22,0.15)", borderRadius: 10, padding: 16, marginBottom: 18, fontSize: 13, color: T.muted, lineHeight: 1.9 }}>
              <div><span style={{ color: T.muted }}>De:</span> <span style={{ fontFamily: "monospace", color: T.yellow }}>{detail.version}</span> → <span style={{ fontFamily: "monospace", color: T.green }}>{detail.latestAvailable}</span></div>
              docker-compose pull → up -d<br />
              <span style={{ color: T.yellow }}>⚠ ~30s de downtime</span>
            </div>
          }
          endpoint={`/clients/${detail.id}/agent/update`}
          body={{ version: detail.latestAvailable }}
          onClose={() => setModal(null)}
          onSuccess={loadAll}
        />
      )}

      {modal === "backup" && detail && (
        <StreamModal
          title={`Backup DB · ${detail.name}`} sub="OwnCloud WebDAV"
          accentColor={T.green}
          confirmContent={
            <div style={{ background: "rgba(34,197,94,0.05)", border: "1px solid rgba(34,197,94,0.12)", borderRadius: 10, padding: 16, marginBottom: 18, fontSize: 13, color: T.muted, lineHeight: 1.9 }}>
              <div><span style={{ color: T.muted }}>OwnCloud:</span> {settings?.owncloud_url || <span style={{ color: T.red }}>No configurado</span>}</div>
              <div><span style={{ color: T.muted }}>Carpeta:</span> <span style={{ fontFamily: "monospace", fontSize: 12 }}>{detail.owncloudFolder || "/backups/default"}</span></div>
              pg_dump → gzip → WebDAV upload
            </div>
          }
          endpoint={`/clients/${detail.id}/agent/backup`}
          onClose={() => setModal(null)}
          onSuccess={loadAll}
        />
      )}

      {modal === "settings" && (
        <SettingsModal
          settings={settings}
          onSave={setSettings}
          onClose={() => setModal(null)}
          onPropagateVersion={propagateVersion}
          clientCount={clients?.length ?? 0}
        />
      )}

      {modal === "ssh" && detail && (
        <SSHTerminal client={detail} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
