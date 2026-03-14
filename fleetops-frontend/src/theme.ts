export const T = {
  bg:        "#0b1528",
  bgCard:    "#112040",
  bgHover:   "#162c55",
  border:    "rgba(255,255,255,0.07)",
  borderAct: "#f97316",
  orange:    "#f97316",
  orangeHov: "#ea6b0a",
  navy:      "#162448",
  text:      "#e8edf5",
  muted:     "#7a95be",
  green:     "#22c55e",
  yellow:    "#fbbf24",
  red:       "#ef4444",
};

export const SC: Record<string, { color: string; bg: string; label: string }> = {
  online:   { color: T.green,  bg: "rgba(34,197,94,0.1)",   label: "Online"      },
  degraded: { color: T.yellow, bg: "rgba(251,191,36,0.1)",  label: "Degradado"   },
  offline:  { color: T.red,    bg: "rgba(239,68,68,0.1)",   label: "Offline"     },
  unknown:  { color: T.muted,  bg: "rgba(122,149,190,0.1)", label: "Desconocido" },
};

export const CC: Record<string, string> = {
  running:    T.green,
  stopped:    T.red,
  restarting: T.yellow,
};

export const PLANS = ["Basic", "Pro", "Enterprise"];

export const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800;900&family=Fira+Code:wght@400;500;600&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(249,115,22,0.3); border-radius: 2px; }
  select option { background: ${T.bgCard}; }
  textarea, input { font-family: inherit; }
  @keyframes pulse  { 0%,100%{opacity:1} 50%{opacity:.3} }
  @keyframes blink  { 0%,100%{opacity:1} 50%{opacity:0} }
  @keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
  .rh:hover { background: ${T.bgHover} !important; cursor: pointer; }
  .tab-btn:hover { color: ${T.text} !important; }
`;
