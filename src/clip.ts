// Records one attempt of the game canvas so the player can save / share the "unfair death" moment.
// Each attempt is only a few seconds long, which is exactly the length short-form platforms want.

const MAX_MS = 30_000;

export class Clip {
  private rec: MediaRecorder | null = null;
  private stopP: Promise<void> | null = null;
  private finishRecording: (()=>void) | null = null;
  private generation=0;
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
    const generation=++this.generation;
    this.blob = null;
    this.stopP=null;this.finishRecording=null;
    const chunks:Blob[]=[];
    let stream:MediaStream|undefined;
    try {
      stream = canvas.captureStream(30);
      const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
      const mime = types.find((m) => MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 2_500_000 } : undefined);
      let finished=false,resolve!:()=>void;
      const done=new Promise<void>(res=>{resolve=res;});
      const finish=()=>{
        if(finished)return;finished=true;
        if(generation===this.generation&&chunks.length)this.blob=new Blob(chunks,{type:rec.mimeType||'video/webm'});
        stream?.getTracks().forEach(track=>track.stop());resolve();
      };
      rec.ondataavailable = (e) => { if (!finished&&e.data.size > 0) chunks.push(e.data); };
      rec.onstop=finish;
      rec.onerror=()=>{finish();if(this.rec===rec)this.rec=null;};
      this.stopP=done;this.finishRecording=finish;
      rec.start(250);
      this.rec = rec;
      this.timer = window.setTimeout(() => void this.stop(), MAX_MS);
    } catch {
      if(this.finishRecording)this.finishRecording();
      else stream?.getTracks().forEach(track=>track.stop());
      this.rec = null;
    }
  }

  pause(): void { try { if (this.rec?.state === 'recording') this.rec.pause(); } catch { /* ignore */ } }
  resume(): void { try { if (this.rec?.state === 'paused') this.rec.resume(); } catch { /* ignore */ } }

  /** Finish the current recording; resolves once the blob is ready. Safe to call when idle. */
  async stop(): Promise<void> {
    window.clearTimeout(this.timer);
    const rec = this.rec;
    const done=this.stopP,finish=this.finishRecording;
    if (!rec) {await done;return;}
    this.rec = null;
    try { if (rec.state !== 'inactive') rec.stop(); } catch { finish?.(); }
    await done;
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
