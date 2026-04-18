import "./styles.css";
import { EOL_MAP, SerialMonitor, type LineKind } from "./serial";

const $ = <T extends HTMLElement = HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

const term = $("terminal");
const statusDot = $("statusDot");
const statusText = $("statusText");
const connectBtn = $<HTMLButtonElement>("connectBtn");
const sendInput = $<HTMLInputElement>("sendInput");
const sendBtn = $<HTMLButtonElement>("sendBtn");
const showTimestamp = $<HTMLInputElement>("showTimestamp");
const autoscroll = $<HTMLInputElement>("autoscroll");
const lineEnding = $<HTMLSelectElement>("lineEnding");

const lockableIds = ["baudRate", "dataBits", "stopBits", "parity", "flowControl"] as const;

function ts(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8) + "." + String(d.getMilliseconds()).padStart(3, "0");
}

function appendLine(kind: LineKind, text: string): void {
  const line = document.createElement("div");
  line.className = "line";
  if (showTimestamp.checked) {
    const t = document.createElement("span");
    t.className = "ts";
    t.textContent = ts();
    line.appendChild(t);
  }
  const c = document.createElement("span");
  c.className = kind;
  const prefix = kind === "tx" ? "→ " : kind === "rx" ? "  " : kind === "err" ? "! " : "· ";
  c.textContent = prefix + text;
  line.appendChild(c);
  term.appendChild(line);
  if (autoscroll.checked) term.scrollTop = term.scrollHeight;
}

function setStatus(state: "connected" | "error" | "idle", text: string): void {
  statusDot.className = "dot " + (state === "idle" ? "" : state);
  statusText.textContent = text;
}

function setConnectedUI(connected: boolean): void {
  connectBtn.textContent = connected ? "Kes" : "Bağlan";
  connectBtn.classList.toggle("primary", !connected);
  connectBtn.classList.toggle("danger", connected);
  sendInput.disabled = !connected;
  sendBtn.disabled = !connected;
  for (const id of lockableIds) {
    $<HTMLSelectElement>(id).disabled = connected;
  }
}

const monitor = new SerialMonitor({
  onLine: appendLine,
  onStatusChange: (state, text) => {
    setStatus(state, text);
    setConnectedUI(state === "connected");
  },
});

if (!SerialMonitor.isSupported()) {
  appendLine("sys", "Web Serial API bu tarayıcıda desteklenmiyor. Chrome / Edge / Opera kullanın (HTTPS veya localhost gerekir).");
  connectBtn.disabled = true;
}

function currentOptions(): SerialOptions {
  return {
    baudRate: parseInt($<HTMLSelectElement>("baudRate").value, 10),
    dataBits: parseInt($<HTMLSelectElement>("dataBits").value, 10) as 7 | 8,
    stopBits: parseInt($<HTMLSelectElement>("stopBits").value, 10) as 1 | 2,
    parity: $<HTMLSelectElement>("parity").value as ParityType,
    flowControl: $<HTMLSelectElement>("flowControl").value as FlowControlType,
  };
}

connectBtn.addEventListener("click", async () => {
  if (monitor.isConnected()) {
    await monitor.disconnect();
  } else {
    try { await monitor.connect(currentOptions()); } catch { /* surfaced via events */ }
  }
});

sendBtn.addEventListener("click", () => {
  const v = sendInput.value;
  if (!v) return;
  void monitor.send(v, EOL_MAP[lineEnding.value] ?? "");
  sendInput.value = "";
});

sendInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); sendBtn.click(); }
});

$("clearBtn").addEventListener("click", () => { term.innerHTML = ""; });

$("downloadBtn").addEventListener("click", () => {
  const text = Array.from(term.querySelectorAll<HTMLDivElement>(".line"))
    .map((l) => l.innerText).join("\n");
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `serial-log-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
  a.click();
  URL.revokeObjectURL(url);
});
