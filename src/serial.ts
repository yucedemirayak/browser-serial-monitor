export type LineKind = "rx" | "tx" | "sys" | "err";

export interface SerialEvents {
  onLine: (kind: LineKind, text: string) => void;
  onStatusChange: (state: "connected" | "error" | "idle", text: string) => void;
}

export class SerialMonitor {
  private port: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private rxBuffer = "";
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();
  private abort = false;

  constructor(private events: SerialEvents) {
    navigator.serial?.addEventListener("disconnect", (e) => {
      if (this.port && (e.target as unknown) === this.port) {
        this.events.onLine("sys", "Cihaz çıkarıldı.");
        void this.disconnect();
      }
    });
  }

  static isSupported(): boolean {
    return "serial" in navigator;
  }

  isConnected(): boolean {
    return this.port !== null;
  }

  async connect(opts: SerialOptions): Promise<void> {
    try {
      this.port = await navigator.serial.requestPort();
      await this.port.open(opts);
      this.writer = this.port.writable!.getWriter();
      this.events.onStatusChange("connected", `Bağlı · ${opts.baudRate} bps`);
      this.events.onLine("sys", `Port açıldı: ${JSON.stringify(opts)}`);
      void this.readLoop();
    } catch (e) {
      const err = e as DOMException;
      if (err.name !== "NotFoundError") {
        this.events.onLine("err", "Bağlantı hatası: " + err.message);
        this.events.onStatusChange("error", "Hata");
      }
      this.port = null;
      throw e;
    }
  }

  private async readLoop(): Promise<void> {
    this.abort = false;
    while (this.port && this.port.readable && !this.abort) {
      this.reader = this.port.readable.getReader();
      try {
        while (true) {
          const { value, done } = await this.reader.read();
          if (done) break;
          if (value) this.handleIncoming(value);
        }
      } catch (e) {
        this.events.onLine("err", "Okuma hatası: " + (e as Error).message);
      } finally {
        this.reader.releaseLock();
        this.reader = null;
      }
    }
  }

  private handleIncoming(bytes: Uint8Array): void {
    this.rxBuffer += this.decoder.decode(bytes, { stream: true });
    let idx: number;
    while ((idx = this.rxBuffer.search(/\r\n|\n|\r/)) !== -1) {
      const line = this.rxBuffer.slice(0, idx);
      const m = this.rxBuffer.slice(idx).match(/^\r\n|^\n|^\r/);
      this.rxBuffer = this.rxBuffer.slice(idx + (m ? m[0].length : 1));
      this.events.onLine("rx", line);
    }
  }

  async disconnect(): Promise<void> {
    this.abort = true;
    try { if (this.reader) await this.reader.cancel(); } catch { /* ignore */ }
    try {
      if (this.writer) {
        await this.writer.close().catch(() => {});
        this.writer.releaseLock();
      }
    } catch { /* ignore */ }
    this.writer = null;
    try { if (this.port) await this.port.close(); }
    catch (e) { this.events.onLine("err", "Kapatma: " + (e as Error).message); }
    this.port = null;
    if (this.rxBuffer) {
      this.events.onLine("rx", this.rxBuffer);
      this.rxBuffer = "";
    }
    this.events.onStatusChange("idle", "Bağlı değil");
    this.events.onLine("sys", "Bağlantı kapatıldı.");
  }

  async send(text: string, eol: string): Promise<void> {
    if (!this.writer) return;
    try {
      await this.writer.write(this.encoder.encode(text + eol));
      this.events.onLine("tx", text);
    } catch (e) {
      this.events.onLine("err", "Gönderme hatası: " + (e as Error).message);
    }
  }
}

export const EOL_MAP: Record<string, string> = {
  "": "",
  lf: "\n",
  cr: "\r",
  crlf: "\r\n",
};
