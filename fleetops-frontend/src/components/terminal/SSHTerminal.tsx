import { useEffect, useRef, useState } from "react";
import { T } from "../../theme";
import { Chip, Btn } from "../ui";
import { WS_BASE, getToken } from "../../api/client";
import type { Client } from "../../types";

interface SSHTerminalProps {
  client: Client;
  onClose: () => void;
}

export function SSHTerminal({ client, onClose }: SSHTerminalProps) {
  const termRef  = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<any>(null);
  const wsRef    = useRef<WebSocket | null>(null);
  const fitRef   = useRef<any>(null);
  const [status, setStatus] = useState<"connecting" | "open" | "closed" | "error">("connecting");
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    const load = async () => {
      if (!(window as any).Terminal) {
        await Promise.all([
          new Promise<void>(r => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xterm/5.3.0/xterm.min.js"; s.onload = () => r(); document.head.appendChild(s); }),
          new Promise<void>(r => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://cdnjs.cloudflare.com/ajax/libs/xterm/5.3.0/xterm.min.css"; l.onload = () => r(); document.head.appendChild(l); }),
        ]);
        await new Promise<void>(r => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xterm/5.3.0/addon-fit.min.js"; s.onload = () => r(); document.head.appendChild(s); });
      }

      const term = new (window as any).Terminal({
        theme: { background: "#080e1c", foreground: T.text, cursor: T.orange, selectionBackground: "rgba(249,115,22,0.3)" },
        fontFamily: "'Fira Code', 'Cascadia Code', monospace",
        fontSize: 13, lineHeight: 1.4, cursorBlink: true,
      });

      const fit = new (window as any).FitAddon.FitAddon();
      term.loadAddon(fit);
      term.open(termRef.current!);
      fit.fit();
      xtermRef.current = term;
      fitRef.current   = fit;

      const ws = new WebSocket(`${WS_BASE}/ws/ssh`);
      wsRef.current = ws;

      ws.onopen = () => ws.send(JSON.stringify({ type: "auth", token: getToken(), clientId: client.id, cols: term.cols, rows: term.rows }));
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === "data")  { term.write(msg.data); setStatus("open"); }
        if (msg.type === "close") { term.write("\r\n\x1b[31m[Conexión cerrada]\x1b[0m\r\n"); setStatus("closed"); }
        if (msg.type === "error") { term.write(`\r\n\x1b[31m✗ ${msg.message}\x1b[0m\r\n`); setStatus("error"); setErrMsg(msg.message); }
      };
      ws.onclose = () => setStatus(s => s === "open" ? "closed" : s);
      term.onData((d: string) => ws.readyState === 1 && ws.send(JSON.stringify({ type: "data", data: d })));

      const onResize = () => { fit.fit(); ws.readyState === 1 && ws.send(JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows })); };
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    };
    load();
    return () => { wsRef.current?.close(); xtermRef.current?.dispose(); };
  }, []);

  const statusColor = { connecting: T.yellow, open: T.green, closed: T.muted, error: T.red }[status];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(5,10,20,0.95)", backdropFilter: "blur(10px)", display: "flex", flexDirection: "column", zIndex: 2000, padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, flexShrink: 0 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor }} />
        <span style={{ fontFamily: "monospace", fontSize: 13, color: T.text }}>SSH · {client.name} · {client.ip}:{client.sshPort || 22}</span>
        <Chip color={statusColor}>{status.toUpperCase()}</Chip>
        <div style={{ flex: 1 }} />
        <Btn small variant="ghost" onClick={() => fitRef.current?.fit()}>⟳ Fit</Btn>
        <Btn small variant="danger" onClick={onClose}>✕ Cerrar</Btn>
      </div>
      {errMsg && <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 8, fontSize: 13, color: T.red, marginBottom: 10 }}>{errMsg}</div>}
      <div ref={termRef} style={{ flex: 1, borderRadius: 10, overflow: "hidden", border: `1px solid ${T.border}` }} />
    </div>
  );
}
