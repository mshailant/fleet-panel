import { useState } from "react";
import { T } from "../../theme";
import { Field, Btn } from "../ui";
import { api } from "../../api/client";

interface LoginProps {
  onLogin: (username: string) => void;
}

export function Login({ onLogin }: LoginProps) {
  const [user, setUser]       = useState("admin");
  const [pass, setPass]       = useState("");
  const [err, setErr]         = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true); setErr("");
    try {
      const r = await api<{ token: string; username: string }>("POST", "/auth/login", { username: user, password: pass });
      localStorage.setItem("fleet_token", r.token);
      onLogin(r.username);
    } catch (e: any) { setErr(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(circle at 20% 50%, rgba(249,115,22,0.06) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(249,115,22,0.04) 0%, transparent 40%)`, pointerEvents: "none" }} />
      <div style={{ width: 380, padding: 40, background: T.bgCard, border: `1px solid ${T.border}`, borderRadius: 16, position: "relative", boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, background: `linear-gradient(135deg, ${T.orange}, #ff9a50)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>⬡</div>
          <div>
            <div style={{ fontWeight: 900, fontSize: 20, letterSpacing: "-.03em", color: T.text }}>
              cine<span style={{ color: T.orange }}>x</span>o
              <span style={{ fontWeight: 400, fontSize: 13, color: T.muted, marginLeft: 8 }}>fleet</span>
            </div>
            <div style={{ fontSize: 10, color: T.muted, letterSpacing: "0.1em" }}>PANEL DE CONTROL</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field label="Usuario" value={user} onChange={setUser} />
          <Field label="Contraseña" value={pass} onChange={setPass} type="password" />
          {err && <div style={{ fontSize: 12, color: T.red, padding: "8px 12px", background: "rgba(239,68,68,0.08)", borderRadius: 6, border: `1px solid rgba(239,68,68,0.2)` }}>{err}</div>}
          <Btn onClick={submit} disabled={loading}>{loading ? "Ingresando…" : "Ingresar"}</Btn>
        </div>
      </div>
    </div>
  );
}
