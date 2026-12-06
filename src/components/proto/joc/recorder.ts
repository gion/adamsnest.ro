// Records the last stretch of a run as a vertical 9:16 video with the song,
// for posting to Instagram / TikTok. MediaRecorder output can't be trimmed
// client-side, so we rotate segments: a new recorder starts every SEG seconds
// and lives at most 2*SEG. On stop, the oldest live one covers at least the
// last SEG seconds (and the whole run when it is shorter than SEG).
// Works in Chrome/Edge (mp4 or webm), Firefox (webm) and Safari 14.5+ (mp4).

export interface Clip { blob: Blob; ext: string; type: string }

const SEG = 45_000;
const OUT_W = 720;
const OUT_H = 1280;
// H.264/AAC MP4 first: it's what Instagram and TikTok take. A bare
// 'video/mp4' can mean VP9-in-MP4 in Chromium, so only use it where WebM
// isn't recordable at all (older Safari, which always gives H.264).
const MP4 = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4;codecs=avc1'];
const WEBM = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
function pickType(): string {
  const ok = (t: string) => MediaRecorder.isTypeSupported(t);
  return MP4.find(ok) ?? (ok('video/webm') ? WEBM.find(ok)! : ok('video/mp4') ? 'video/mp4' : '');
}

interface Seg { rec: MediaRecorder; chunks: Blob[]; at: number; done: Promise<Blob> }

export interface Recorder {
  supported: boolean;
  /** The 9:16 canvas the game composes each frame into. */
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  start(): void;
  stop(): Promise<Clip | null>;
  cancel(): void;
}

export function createRecorder(getAudio: () => MediaStream | null): Recorder {
  const canvas = document.createElement('canvas');
  canvas.width = OUT_W;
  canvas.height = OUT_H;
  const ctx = canvas.getContext('2d')!;
  const type = typeof MediaRecorder !== 'undefined' && 'captureStream' in canvas
    ? pickType()
    : '';
  const supported = !!type;
  let stream: MediaStream | null = null;
  let segs: Seg[] = [];
  let timer = 0;

  function startSeg() {
    if (!stream) return;
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 3_500_000, audioBitsPerSecond: 128_000 });
    const done = new Promise<Blob>((resolve) => {
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => resolve(new Blob(chunks, { type: type.split(';')[0] }));
    });
    rec.start(1000);
    segs.push({ rec, chunks, at: performance.now(), done });
    // Keep two: the older one started between SEG and 2*SEG ago.
    while (segs.length > 2) {
      const old = segs.shift()!;
      if (old.rec.state !== 'inactive') old.rec.stop();
    }
  }

  function stopAll() {
    window.clearInterval(timer);
    segs.forEach((s) => { if (s.rec.state !== 'inactive') s.rec.stop(); });
  }

  return {
    supported,
    ctx,
    width: OUT_W,
    height: OUT_H,
    start() {
      if (!supported) return;
      this.cancel();
      stream = (canvas as HTMLCanvasElement & { captureStream(fps?: number): MediaStream }).captureStream(30);
      const audio = getAudio();
      audio?.getAudioTracks().forEach((t) => stream!.addTrack(t));
      startSeg();
      timer = window.setInterval(startSeg, SEG);
    },
    async stop() {
      if (!segs.length) return null;
      const oldest = segs[0];
      stopAll();
      const blob = await oldest.done;
      segs = [];
      stream?.getVideoTracks().forEach((t) => t.stop());
      stream = null;
      if (!blob.size) return null;
      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      return { blob, ext, type: blob.type };
    },
    cancel() {
      stopAll();
      segs = [];
      stream?.getVideoTracks().forEach((t) => t.stop());
      stream = null;
    },
  };
}
