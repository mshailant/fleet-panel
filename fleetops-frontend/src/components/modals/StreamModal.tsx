import { useState } from "react";
import { T } from "../../theme";
import { Modal, Btn } from "../ui";
import { API, getToken } from "../../api/client";

interface StreamModalProps {
  title: string;
  sub?: string;
  confirmContent: React.ReactNode;
  endpoint: string;
  method?: string;
  body?: Record<string, any>;
  onClose: () => void;
  onSuccess?: () => void;
  accentColor?: string;
}

export function StreamModal({ title, sub, confirmContent, endpoint, method = "POST", body = {}, onClose, onSuccess, accentColor }: StreamModalProps) {
  const [step, setStep] = useState<"confirm" | "running" | "done">("confirm");
  const [log, setLog]   = useState<Array<{ text: string; type: string }>>([]);
  const [prog, setProg] = useState(0);
  const accent = accentColor || T.orange;

  const run = async () => {
    setStep("running");
    try {
      const r = await fetch(`${API}${endpoint}`, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify(body),
      });
      const reader = r.body!.getReader();
      const dec    = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop()!;
        for (const part of parts) {
          if (!part.startsWith("data:")) continue;
          const msg = JSON.parse(part.slice(5).trim());
          setLog(l => [...l, { text: msg.data, type: msg.type }]);
          setProg(p => Math.min(p + 8, msg.type === "done" ? 100 : 92));
          if (msg.type === "done") { setStep("done"); onSuccess?.(); }
          if (msg.type === "error") setStep("done");
        }
      }
    } catch (e: any) {
      setLog(l => [...l, { text: `✗ ${e.message}`, type: "error" }]);
      setStep("done");
    }
  };

  return (
    <Modal title={title} sub={sub} onClose={onClose}>
      {step === "confirm" && (
        <>
          {confirmContent}
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <Btn variant="outline" onClick={onClose}>Cancelar</Btn>
            <Btn onClick={run} style={{ background: accent, borderColor: accent }}>Confirmar</Btn>
          </div>
        </>
      )}
      {(step === "running" || step === "done") && (
        <>
          {step === "running" && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: T.muted, marginBottom: 5 }}>
                <span>Progreso</span><span style={{ fontFamily: "monospace" }}>{prog}%</span>
              </div>
              <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.07)" }}>
                <div style={{ height: "100%", width: `${prog}%`, background: accent, borderRadius: 2, transition: "width .4s" }} />
              </div>
            </div>
          )}
          <div style={{ background: "#06080f", borderRadius: 10, padding: 16, fontFamily: "'Fira Code', monospace", fontSize: 12, lineHeight: 1.9, minHeight: 180, border: `1px solid ${T.border}`, marginBottom: 14, maxHeight: 300, overflowY: "auto" }}>
            {log.map((l, i) => (
              <div key={i} style={{ color: l.type === "done" ? T.green : l.type === "error" ? T.red : l.text?.startsWith("$") ? T.orange : T.muted }}>{l.text}</div>
            ))}
            {step === "running" && <span style={{ animation: "blink 1s infinite", color: accent }}>█</span>}
          </div>
          {step === "done" && <Btn onClick={onClose} style={{ background: accent, borderColor: accent }}>Cerrar</Btn>}
        </>
      )}
    </Modal>
  );
}
