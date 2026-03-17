import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api } from "@/api/client";
import type { AuthPayload } from "@/types";

interface LoginProps {
  onLogin: (username: string, role: string) => void;
}

export function Login({ onLogin }: LoginProps) {
  const [user, setUser]       = useState("admin");
  const [pass, setPass]       = useState("");
  const [err, setErr]         = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true); setErr("");
    try {
      const r = await api<AuthPayload>("POST", "/auth/login", { username: user, password: pass });
      localStorage.setItem("fleet_token", r.token);
      localStorage.setItem("fleet_role", r.role);
      onLogin(r.username, r.role);
    } catch (e: any) { setErr(e.message); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_50%,rgba(250,104,25,0.08),transparent_60%),radial-gradient(ellipse_at_80%_20%,rgba(24,26,110,0.06),transparent_50%)] pointer-events-none" />
      <Card className="w-full max-w-sm relative shadow-xl">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
              C
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight">
                cine<span className="text-primary">x</span>o
                <span className="text-sm font-normal text-muted-foreground ml-2">fleet</span>
              </div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-widest">
                panel de control
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Usuario</label>
            <Input value={user} onChange={e => setUser(e.target.value)} autoComplete="username" />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Contraseña</label>
            <Input
              type="password"
              value={pass}
              onChange={e => setPass(e.target.value)}
              onKeyDown={e => e.key === "Enter" && submit()}
              autoComplete="current-password"
            />
          </div>
          {err && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">
              {err}
            </div>
          )}
          <Button onClick={submit} disabled={loading} className="w-full mt-1">
            {loading ? "Ingresando…" : "Ingresar"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
