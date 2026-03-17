import { useState, useEffect } from "react";
import { T } from "../../theme";
import { Modal, Btn, Field, Sel } from "../ui";
import { api } from "../../api/client";
import type { User, Role } from "../../types";

const ROLE_LABELS = {
  admin:    { label: "Admin",    color: T.orange, desc: "Acceso total" },
  operator: { label: "Operator", color: T.yellow, desc: "Reiniciar y ver logs" },
  viewer:   { label: "Viewer",   color: T.muted,  desc: "Solo lectura" },
};

interface UsersModalProps {
  onClose: () => void;
}

export function UsersModal({ onClose }: UsersModalProps) {
  const [users,   setUsers]   = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [view,    setView]    = useState<"list" | "new" | "edit">("list");
  const [editing, setEditing] = useState<User | null>(null);

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await api<User[]>("GET", "/users");
      setUsers(data);
    } finally { setLoading(false); }
  };

  const deleteUser = async (id: number) => {
    if (!confirm("¿Eliminar este usuario?")) return;
    await api("DELETE", `/users/${id}`);
    setUsers(us => us.filter(u => u.id !== id));
  };

  return (
    <Modal title="Usuarios" sub="Gestión de acceso" onClose={onClose} wide>
      {view === "list" && (
        <>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 18 }}>
            <Btn small onClick={() => { setEditing(null); setView("new"); }}>+ Nuevo usuario</Btn>
          </div>

          {loading ? (
            <div style={{ textAlign: "center", color: T.muted, padding: "40px 0" }}>Cargando…</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {users.map(u => (
                <div key={u.id} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "13px 18px", borderRadius: 10,
                  border: `1px solid ${T.border}`, background: "rgba(255,255,255,0.02)",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    {/* Avatar */}
                    <div style={{
                      width: 36, height: 36, borderRadius: "50%",
                      background: `linear-gradient(135deg, ${ROLE_LABELS[u.role as Role]?.color || T.muted}33, ${ROLE_LABELS[u.role as Role]?.color || T.muted}11)`,
                      border: `1px solid ${ROLE_LABELS[u.role as Role]?.color || T.muted}44`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 800, fontSize: 14, color: ROLE_LABELS[u.role as Role]?.color || T.muted,
                    }}>
                      {u.username[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: T.text }}>
                        {u.fullName || u.username}
                        {u.fullName && <span style={{ fontWeight: 400, fontSize: 11, color: T.muted, marginLeft: 8 }}>@{u.username}</span>}
                      </div>
                      {u.email && <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{u.email}</div>}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{
                      fontSize: 10, padding: "3px 10px", borderRadius: 4, fontWeight: 700,
                      background: `${ROLE_LABELS[u.role as Role]?.color || T.muted}18`,
                      color: ROLE_LABELS[u.role as Role]?.color || T.muted,
                    }}>
                      {ROLE_LABELS[u.role as Role]?.label || u.role}
                    </span>
                    <span style={{ fontSize: 10, color: T.muted }}>
                      {ROLE_LABELS[u.role as Role]?.desc}
                    </span>
                    <Btn small variant="ghost" onClick={() => { setEditing(u); setView("edit"); }}>✎</Btn>
                    <Btn small variant="danger" onClick={() => deleteUser(u.id)}>✕</Btn>
                  </div>
                </div>
              ))}
              {!users.length && (
                <div style={{ textAlign: "center", color: T.muted, padding: "40px 0" }}>Sin usuarios</div>
              )}
            </div>
          )}
        </>
      )}

      {(view === "new" || view === "edit") && (
        <UserForm
          user={editing}
          onSave={async () => { await loadUsers(); setView("list"); }}
          onCancel={() => setView("list")}
        />
      )}
    </Modal>
  );
}

// ─── UserForm ─────────────────────────────────────────────────────────────────
function UserForm({ user, onSave, onCancel }: { user: User | null; onSave: () => void; onCancel: () => void }) {
  const [f, setF] = useState({
    username: user?.username || "",
    password: "",
    role:     user?.role     || "viewer",
    fullName: user?.fullName || "",
    email:    user?.email    || "",
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const set = (k: string) => (v: string) => setF(p => ({ ...p, [k]: v }));

  const save = async () => {
    if (!f.username) { setError("El usuario es requerido"); return; }
    if (!user && !f.password) { setError("La contraseña es requerida"); return; }
    setSaving(true); setError("");
    try {
      if (user) {
        await api("PUT", `/users/${user.id}`, {
          role:     f.role,
          fullName: f.fullName || undefined,
          email:    f.email    || undefined,
          ...(f.password ? { password: f.password } : {}),
        });
      } else {
        await api("POST", "/users", f);
      }
      onSave();
    } catch (e: any) { setError(e.message); }
    setSaving(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 4 }}>
        {user ? `Editando: ${user.username}` : "Nuevo usuario"}
      </div>

      {!user && <Field label="Usuario" value={f.username} onChange={set("username")} placeholder="juan.perez" mono />}
      <Field label="Nombre completo" value={f.fullName} onChange={set("fullName")} placeholder="Juan Pérez" />
      <Field label="Email" value={f.email} onChange={set("email")} placeholder="juan@cinexo.com" type="email" />
      <Field
        label={user ? "Nueva contraseña (dejar vacío para no cambiar)" : "Contraseña"}
        value={f.password} onChange={set("password")} type="password"
      />
      <Sel
        label="Rol"
        value={f.role}
        onChange={set("role")}
        options={[
          { value: "admin",    label: "Admin — acceso total" },
          { value: "operator", label: "Operator — reiniciar y ver logs" },
          { value: "viewer",   label: "Viewer — solo lectura" },
        ]}
      />

      {/* Role description */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${T.border}`, borderRadius: 8, padding: 12, fontSize: 11, color: T.muted, lineHeight: 1.9 }}>
        {f.role === "admin"    && <><span style={{ color: T.orange }}>Admin:</span> acceso total — crear/editar clientes, updates, backups, SSH, gestión de usuarios</>}
        {f.role === "operator" && <><span style={{ color: T.yellow }}>Operator:</span> puede ver métricas, logs y reiniciar contenedores — sin acceso a updates, backups ni gestión de clientes</>}
        {f.role === "viewer"   && <><span style={{ color: T.muted }}>Viewer:</span> solo lectura — puede ver métricas, estado y logs pero no puede ejecutar ninguna acción</>}
      </div>

      {error && (
        <div style={{ fontSize: 12, color: T.red, padding: "8px 12px", background: "rgba(239,68,68,0.08)", borderRadius: 6 }}>{error}</div>
      )}

      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
        <Btn variant="outline" onClick={onCancel}>Cancelar</Btn>
        <Btn onClick={save} disabled={saving}>{saving ? "Guardando…" : user ? "Guardar cambios" : "Crear usuario"}</Btn>
      </div>
    </div>
  );
}
