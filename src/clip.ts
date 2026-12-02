// Records one attempt of the game canvas so the player can save / share the "unfair death" moment.
// Each attempt is only a few seconds long, which is exactly the length short-form platforms want.

const MAX_MS = 30_000;

class Clip {
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private stopP: Promise<void> | null = null;
  private timer = 0;
  blob: Blob | null = null;

  get supported(): boolean {
    return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined'
      && typeof HTMLCanvasElement.prototype.captureStream === 'function';
  }

  get has(): boolean { return !!this.blob && this.blob.size > 0; }

  /** Begin recording a fresh attempt (drops the previous clip). */
  start(canvas: HTMLCanvasElement): void {
    if (!this.supported) return;
    void this.stop();
    this.blob = null;
    this.chunks = [];
    try {
      const stream = canvas.captureStream(30);
      const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
      const mime = types.find((m) => MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 2_500_000 } : undefined);
      rec.ondataavailable = (e) => { if (e.data.size > 0) this.chunks.push(e.data); };
      this.stopP = new Promise<void>((res) => {
        rec.onstop = () => {
          if (this.chunks.length) this.blob = new Blob(this.chunks, { type: rec.mimeType || 'video/webm' });
          res();
        };
      });
      rec.start(250);
      this.rec = rec;
      this.timer = window.setTimeout(() => void this.stop(), MAX_MS);
    } catch {
      this.rec = null;
    }
  }

  pause(): void { try { if (this.rec?.state === 'recording') this.rec.pause(); } catch { /* ignore */ } }
  resume(): void { try { if (this.rec?.state === 'paused') this.rec.resume(); } catch { /* ignore */ } }

  /** Finish the current recording; resolves once the blob is ready. Safe to call when idle. */
  async stop(): Promise<void> {
    window.clearTimeout(this.timer);
    const rec = this.rec;
    if (!rec) return;
    this.rec = null;
    try { if (rec.state !== 'inactive') rec.stop(); } catch { /* ignore */ }
    await this.stopP;
  }

  /** Share through the native sheet when possible (phones), otherwise download the file. */
  async save(name: string, shareText: string): Promise<'shared' | 'saved' | 'fail'> {
    await this.stop();
    if (!this.blob) return 'fail';
    const ext = this.blob.type.includes('mp4') ? 'mp4' : 'webm';
    const file = new File([this.blob], `${name}.${ext}`, { type: this.blob.type });
    try {
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], text: shareText });
        return 'shared';
      }
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'fail'; // the player closed the share sheet
    }
    try {
      const url = URL.createObjectURL(this.blob);
      const a = document.createElement('a');
      a.href = url; a.download = file.name;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      return 'saved';
    } catch {
      return 'fail';
    }
  }
}

export const clip = new Clip();
