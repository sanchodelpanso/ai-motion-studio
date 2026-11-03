// The microphone for the recording studio: a stream from the chosen input, its level while you speak, and takes cut
// from it. Samples come raw from an AudioWorklet at the input's own rate, with no gain control or echo cancelling
// (they change a voice), and the moment before each take is kept as pre-roll, so a line begun early is not clipped.
// A take ends where the worklet is told to flush: what it heard until then, however late it reaches the page, is the
// take's, and what it hears after is the next one's.

const TAP = `class Tap extends AudioWorkletProcessor {
  constructor() {
    super(); this.buf = new Float32Array(2048); this.n = 0;
    this.port.onmessage = () => { this.port.postMessage(this.buf.slice(0, this.n)); this.n = 0; this.port.postMessage('flushed'); };
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) for (let i = 0; i < ch.length; i++) { this.buf[this.n++] = ch[i]; if (this.n === this.buf.length) { this.port.postMessage(this.buf, [this.buf.buffer]); this.buf = new Float32Array(2048); this.n = 0; } }
    return true;
  }
}
registerProcessor('booth-tap', Tap);`;

export interface MicOptions { deviceId?: string; noiseSuppression: boolean }
export interface MicLevel { peak: number; rms: number }

const PREROLL = 0.3;

export class Mic {
  private chunks: Float32Array[] | null = null;
  /** A take that has ended, collecting what the worklet heard before it flushed. */
  private ending: { chunks: Float32Array[]; done(samples: Float32Array): void }[] = [];
  private recent: Float32Array[] = [];
  private started = 0;
  private live!: () => void;
  /** Resolves once the input sends sound. */
  private heardOnce = new Promise<void>(resolve => { this.live = resolve; });
  /** The level of the last few milliseconds heard, 0–1. */
  level: MicLevel = { peak: 0, rms: 0 };

  private constructor(private ctx: AudioContext, private stream: MediaStream, private node: AudioWorkletNode) {
    node.port.onmessage = (e: MessageEvent<Float32Array | 'flushed'>) => e.data === 'flushed' ? this.flushed() : this.heard(e.data);
  }

  static async open(options: MicOptions): Promise<Mic> {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser gives no access to a microphone.');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: {
      ...(options.deviceId && { deviceId: { exact: options.deviceId } }), channelCount: 1,
      echoCancellation: false, autoGainControl: false, noiseSuppression: options.noiseSuppression,
    } }).catch((e: DOMException) => {
      const gone = e.name === 'NotFoundError' || e.name === 'OverconstrainedError';
      const error = new Error(e.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it for the studio (on a Mac: System Settings › Privacy & Security › Microphone), then try again.'
        : gone ? 'That microphone is not connected. Choose another input.' : e.message);
      // The input asked for is not there (unplugged, or its id changed since it was chosen): the system's may be.
      if (gone) error.name = 'MicGone';
      throw error;
    });
    const ctx = new AudioContext();
    try {
      const url = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' }));
      await ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      const node = new AudioWorkletNode(ctx, 'booth-tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
      // Pulled through a silent gain, so the worklet runs without the input being heard.
      const mute = ctx.createGain(); mute.gain.value = 0;
      ctx.createMediaStreamSource(stream).connect(node).connect(mute).connect(ctx.destination);
      await ctx.resume();
      const mic = new Mic(ctx, stream, node);
      // A take begun before any sound arrives would be empty.
      const quiet = await Promise.race([mic.heardOnce.then(() => false), new Promise<boolean>(r => setTimeout(r, 5000, true))]);
      if (quiet) { await mic.close(); throw new Error('No sound comes from that microphone. Check it is connected and not muted, or choose another input.'); }
      return mic;
    } catch (e) { stream.getTracks().forEach(t => t.stop()); await ctx.close(); throw e; }
  }

  get rate() { return this.ctx.sampleRate; }
  get label() { return this.stream.getAudioTracks()[0]?.label ?? ''; }
  get recording() { return !!this.chunks; }
  /** Seconds since the take began. */
  get elapsed() { return this.chunks ? (performance.now() - this.started) / 1000 : 0; }
  /** Seconds into the take now: its pre-roll and the time since it began. */
  get position() { return this.chunks ? this.prerolled + this.elapsed : 0; }
  private prerolled = 0;

  private heard(chunk: Float32Array) {
    if (!chunk.length) return;
    this.live();
    let peak = 0, sum = 0;
    for (let i = 0; i < chunk.length; i++) { const a = Math.abs(chunk[i]); if (a > peak) peak = a; sum += chunk[i] * chunk[i]; }
    this.level = { peak, rms: Math.sqrt(sum / chunk.length) };
    if (this.ending.length) { this.ending[0].chunks.push(chunk); return; }
    if (this.chunks) { this.chunks.push(chunk); return; }
    this.recent.push(chunk);
    let kept = this.recent.reduce((n, c) => n + c.length, 0);
    while (this.recent.length > 1 && kept - this.recent[0].length >= PREROLL * this.rate) kept -= this.recent.shift()!.length;
  }

  /** Begins a take; with pre-roll, from a moment before now. */
  start(preroll = true) {
    this.chunks = preroll && !this.ending.length ? [...this.recent] : [];
    this.prerolled = this.chunks.reduce((n, c) => n + c.length, 0) / this.rate;
    this.recent = [];
    this.started = performance.now();
  }

  /** Ends the take; its samples once all it heard has arrived. A take begun meanwhile starts where this one ends. */
  stop(): Promise<Float32Array> {
    const chunks = this.chunks ?? [];
    this.chunks = null;
    return new Promise(done => { this.ending.push({ chunks, done }); this.node.port.postMessage('flush'); });
  }

  private flushed() {
    const take = this.ending.shift();
    if (!take) return;
    const out = new Float32Array(take.chunks.reduce((n, c) => n + c.length, 0));
    let at = 0;
    for (const c of take.chunks) { out.set(c, at); at += c.length; }
    take.done(out);
  }

  async close() {
    this.chunks = null;
    for (const take of this.ending.splice(0)) take.done(new Float32Array());
    this.node.port.onmessage = null;
    this.stream.getTracks().forEach(t => t.stop());
    await this.ctx.close().catch(() => undefined);
  }
}

/** The audio inputs there are; their names only once the microphone has been allowed. */
export async function audioInputs(): Promise<{ id: string; label: string }[]> {
  const devices = await navigator.mediaDevices?.enumerateDevices?.().catch(() => []) ?? [];
  return devices.filter(d => d.kind === 'audioinput' && d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || `Microphone ${i + 1}` }));
}
