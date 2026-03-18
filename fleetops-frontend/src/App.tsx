import { useState, useEffect, useCallback } from "react";
import { api, getToken } from "@/api/client";
import { Login } from "@/components/clients/Login";
import { ClientForm } from "@/components/clients/ClientForm";
import { ClientDetail } from "@/components/clients/ClientDetail";
import { AppLayout } from "@/components/layout/AppLayout";
import { Dashboard } from "@/components/sections/Dashboard";
import { Servers } from "@/components/sections/Servers";
import { SSHTerminal } from "@/components/terminal/SSHTerminal";
import { StreamModal } from "@/components/modals/StreamModal";
import { SettingsModal } from "@/components/modals/SettingsModal";
import { UsersModal } from "@/components/modals/UsersModal";
import type { Client, Settings, Role } from "@/types";
import type { Section } from "@/components/layout/AppLayout";

type Modal = "add" | "edit" | "update" | "rollback" | "backup" | "settings" | "ssh" | "users" | null;

const getRole = (): Role => {
  const token = localStorage.getItem("fleet_token");
  if (!token) return "viewer";
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return (payload.role as Role) || "viewer";
  } catch { return "viewer"; }
};

export default function FleetOps() {
  const [authed, setAuthed] = useState(!!getToken());
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<Role>(getRole());
  const [clients, setClients] = useState<Client[] | null>(null);
  const [settings, setSettings] = useState<Settings>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [section, setSection] = useState<Section>("dashboard");
  const [modal, setModal] = useState<Modal>(null);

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
      if (e.message.includes("401")) {
        localStorage.removeItem("fleet_token");
        localStorage.removeItem("fleet_role");
        setAuthed(false);
      }
    }
  }, []);

  useEffect(() => { if (authed) loadAll(); }, [authed, loadAll]);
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

  const logout = () => {
    localStorage.removeItem("fleet_token");
    localStorage.removeItem("fleet_role");
    setAuthed(false);
  };

  const detail = selected ? clients?.find(c => c.id === selected) ?? null : null;
  const counts = clients
    ? {
      online: clients.filter(c => c.status === "online").length,
      degraded: clients.filter(c => c.status === "degraded").length,
      offline: clients.filter(c => c.status === "offline").length,
      updates: clients.filter(c => c.pendingUpdate).length,
    }
    : { online: 0, degraded: 0, offline: 0, updates: 0 };

  const handleSelectServer = (id: string) => {
    setSelected(id);
    setSection("servers");
  };

  if (!authed) return (
    <Login onLogin={(u, r) => {
      setAuthed(true);
      setUsername(u);
      setRole(r as Role);
    }} />
  );

  return (
    <AppLayout
      username={username}
      role={role}
      counts={counts}
      clientCount={clients?.length ?? 0}
      section={section}
      onSectionChange={s => { setSection(s); if (s !== "servers") setSelected(null); }}
      onSync={loadAll}
      onAddClient={() => setModal("add")}
      onLogout={logout}
    >
      {/* Dashboard */}
      {section === "dashboard" && (
        <Dashboard
          clients={clients || []}
          onSelectServer={handleSelectServer}
        />
      )}

      {/* Servers */}
      {section === "servers" && (
        <div className="flex h-full">
          <Servers
            clients={clients || []}
            selected={selected}
            role={role}
            onSelect={setSelected}
            onAddClient={() => setModal("add")}
          />
          <div className="flex-1 overflow-y-auto">
            {detail ? (
              <ClientDetail
                detail={detail}
                role={role}
                onSSH={() => setModal("ssh")}
                onUpdate={() => setModal("update")}
                onRollback={() => setModal("rollback")}
                onBackup={() => setModal("backup")}
                onEdit={() => setModal("edit")}
                onDelete={() => deleteClient(detail.id)}
              />
            ) : (
              <div className="flex h-full items-center justify-center flex-col gap-3 text-muted-foreground">
                <div className="text-5xl opacity-10">⬡</div>
                <p className="text-sm font-mono">Seleccioná un servidor</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Users */}
      {section === "users" && role === "admin" && (
        <div className="p-6">
          <UsersModal onClose={() => { }} inline />
        </div>
      )}

      {/* Settings */}
      {section === "settings" && role === "admin" && (
        <div className="p-6 max-w-2xl">
          <SettingsModal
            settings={settings}
            onSave={setSettings}
            onClose={() => { }}
            onPropagateVersion={propagateVersion}
            clientCount={clients?.length ?? 0}
            inline
          />
        </div>
      )}

      {/* Modals */}
      {modal === "add" && role === "admin" && (
        <ClientForm
          onSave={c => { setClients(cs => [...(cs || []), c]); setSelected(c.id); setSection("servers"); setModal(null); }}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "edit" && detail && role === "admin" && (
        <ClientForm
          client={detail}
          onSave={c => { setClients(cs => cs!.map(x => x.id === c.id ? c : x)); setModal(null); }}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "update" && detail && role === "admin" && (
        <StreamModal
          title={`Actualizar · ${detail.name}`} sub="Docker Update"
          showVersionSelect
          currentVersion={detail.version}
          confirmContent={
            <div className="bg-primary/5 border border-primary/15 rounded-lg p-4 text-sm text-muted-foreground leading-relaxed space-y-1">
              <div>Versión actual: <span className="font-mono text-yellow-500">{detail.version}</span></div>
              <div className="text-xs">docker compose pull → up -d</div>
              <div className="text-yellow-500 text-xs">⚠ ~30s de downtime</div>
            </div>
          }
          endpoint={`/clients/${detail.id}/agent/update`}
          body={{}}
          onClose={() => setModal(null)}
          onSuccess={loadAll}
        />
      )}
      {modal === "rollback" && detail && role === "admin" && (
        <StreamModal
          title={`Rollback · ${detail.name}`} sub="Docker Rollback"
          showVersionSelect
          currentVersion={detail.version}
          confirmContent={
            <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-4 text-sm text-muted-foreground leading-relaxed space-y-1">
              <div>Versión actual: <span className="font-mono text-yellow-500">{detail.version}</span></div>
              <div className="text-xs">Seleccioná la versión a la que querés volver</div>
              <div className="text-yellow-500 text-xs">⚠ ~30s de downtime</div>
            </div>
          }
          endpoint={`/clients/${detail.id}/agent/rollback`}
          body={{}}
          onClose={() => setModal(null)}
          onSuccess={loadAll}
        />
      )}
      {modal === "backup" && detail && role === "admin" && (
        <StreamModal
          title={`Backup DB · ${detail.name}`} sub="OwnCloud WebDAV"
          accentColor="green"
          confirmContent={
            <div className="bg-green-500/5 border border-green-500/15 rounded-lg p-4 mb-4 text-sm text-muted-foreground leading-relaxed">
              <div>OwnCloud: {settings?.owncloud_url || <span className="text-destructive">No configurado</span>}</div>
              <div>Carpeta: <span className="font-mono text-xs">{detail.owncloudFolder || "/backups/default"}</span></div>
              pg_dump → gzip → WebDAV upload
            </div>
          }
          endpoint={`/clients/${detail.id}/agent/backup`}
          onClose={() => setModal(null)}
          onSuccess={loadAll}
        />
      )}
      {modal === "ssh" && detail && (
        <SSHTerminal client={detail} onClose={() => setModal(null)} />
      )}
    </AppLayout>
  );
}