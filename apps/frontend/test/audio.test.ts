import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installWindow } from './helpers/stubs';

const win = installWindow();

// ---- fake Web Audio ----------------------------------------------------------------------
type Node = FakeNode;
const created: FakeNode[] = [];
class FakeParam {
  value = 0;
  ops: string[] = [];
  setValueAtTime(v: number, t: number) { this.value = v; this.ops.push(`set:${v}@${t}`); }
  linearRampToValueAtTime(v: number, t: number) { this.ops.push(`ramp:${v}@${t}`); }
  cancelScheduledValues() { this.ops.push('cancel'); }
  setTargetAtTime(v: number, t: number, k: number) { this.ops.push(`target:${v}@${t}/${k}`); }
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  type = '';
  loop = false;
  buffer: unknown = null;
  connected: Node[] = [];
  started = false;
  stopped = false;
  disconnected = false;
  constructor(public kind: string) { created.push(this); }
  connect(n: Node) { this.connected.push(n); return n; }
  disconnect() { this.disconnected = true; }
  start() { this.started = true; }
  stop() { this.stopped = true; }
}
class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state = 'suspended';
  currentTime = 10;
  sampleRate = 100;
  destination = new FakeNode('destination');
  resumed = 0;
  buffers = 0;
  constructor() { FakeAudioContext.instances.push(this); }
  resume() { this.resumed += 1; this.state = 'running'; return Promise.resolve(); }
  createGain() { return new FakeNode('gain'); }
  createOscillator() { return new FakeNode('osc'); }
  createBiquadFilter() { return new FakeNode('filter'); }
  createBufferSource() { return new FakeNode('source'); }
  createBuffer(_c: number, length: number) {
    this.buffers += 1;
    const data = new Float32Array(length);
    return { getChannelData: () => data, length };
  }
}
(globalThis as Record<string, unknown>).AudioContext = FakeAudioContext;
// make the chirp timers deterministic: window.setTimeout is the stub, Math.random is fixed
const realRandom = Math.random;

// Howler needs a DOM; replace the parts of Howl that touch it with recorders
const { Howl } = await import('howler');
const howlLog: Array<{ op: string; args: unknown[] }> = [];
let nextSoundId = 1;
const proto = Howl.prototype as unknown as Record<string, (...args: unknown[]) => unknown>;
proto.init = function (this: { src?: unknown }, o: unknown) {
  this.src = (o as { src: string[] }).src;
  howlLog.push({ op: 'new', args: [(o as { src: string[] }).src[0]] });
  return this;
};
proto.play = () => {
  const id = nextSoundId++;
  howlLog.push({ op: 'play', args: [id] });
  return id;
};
proto.volume = (...args: unknown[]) => (howlLog.push({ op: 'volume', args }), 0);
proto.rate = (...args: unknown[]) => (howlLog.push({ op: 'rate', args }), 0);

const ambience = await import('../src/features/room/ambience');
const { useAudioSettings } = await import('../src/lib/audio-settings');
const { usePortfolioStore } = await import('../src/lib/store');
const sfx = await import('../src/features/room/sfx');

beforeEach(() => {
  created.length = 0;
  win.timers.clear();
  Math.random = realRandom;
});

let outputGain: FakeNode | undefined;
const ctx = () => FakeAudioContext.instances[0]!;
const ofKind = (kind: string) => created.filter((n) => n.kind === kind);

test('setAmbienceVolume does nothing before any ambience started', () => {
  ambience.setAmbienceVolume(1);
  assert.equal(FakeAudioContext.instances.length, 0);
});

test('playAmbience builds noise + filter, resumes a suspended context and fades in', () => {
  ambience.playAmbience('archive', 'midday');
  assert.equal(FakeAudioContext.instances.length, 1);
  assert.equal(ctx().resumed, 1);
  const source = ofKind('source')[0]!;
  assert.equal(source.loop, true);
  assert.equal(source.started, true);
  assert.ok(source.buffer, 'brown noise buffer attached');
  const filter = ofKind('filter')[0]!;
  assert.equal(filter.type, 'lowpass');
  assert.equal(filter.frequency.value, 300);
  const bus = ofKind('gain').find((g) => g.gain.ops.some((o) => o.startsWith('ramp:1@')))!;
  assert.deepEqual(bus.gain.ops, ['ramp:1@11.5']);
  outputGain = created.find((n) => n.connected.includes(ctx().destination)) ?? outputGain;
  assert.equal(ofKind('osc').length, 0, 'archive has no tones');
});

test('rooms with tones start one oscillator per tone, with the swell on ai', () => {
  ambience.playAmbience('backend', 'midday');
  const tones = ofKind('osc');
  assert.deepEqual(tones.map((t) => t.frequency.value), [120, 240]);
  assert.ok(tones.every((t) => t.started && t.type === 'sine'));
  created.length = 0;
  ambience.playAmbience('ai', 'midday');
  const freqs = ofKind('osc').map((t) => t.frequency.value);
  assert.deepEqual(freqs, [0.08, 220, 329.6], 'lfo first, then the tones');
});

test('the main room chirps crickets at night and dusk only', () => {
  ambience.playAmbience('main', 'midday');
  assert.equal(ofKind('osc').length, 0);
  created.length = 0;
  win.timers.clear();
  ambience.playAmbience('main', 'night');
  const cricket = ofKind('osc')[0]!;
  assert.equal(cricket.frequency.value, 4400);
  assert.ok([...win.timers.values()].some((t) => t.ms >= 900 && t.ms < 3500), 'a chirp is scheduled');
  const gate = ofKind('gain').find((g) => g.gain.ops.some((o) => o.startsWith('set:0.006')))!;
  assert.equal(gate.gain.ops.filter((o) => o.startsWith('set:0.006')).length, 3);
  created.length = 0;
  ambience.playAmbience('main', 'dusk');
  assert.equal(ofKind('osc').length, 1);
});

test('starting another room fades the previous one and releases its nodes after the fade', () => {
  ambience.playAmbience('backend', 'midday');
  const first = created.slice();
  const bus = first.find((n) => n.kind === 'gain' && n.gain.ops.includes('ramp:1@11.5'))!;
  win.timers.clear();
  ambience.playAmbience('systems', 'midday');
  assert.ok(bus.gain.ops.includes('cancel'));
  assert.ok(bus.gain.ops.includes('ramp:0@10.8'), 'faded out over 0.8s');
  const release = [...win.timers.values()].find((t) => t.ms === 900)!;
  assert.ok(release);
  assert.equal(bus.disconnected, false, 'still connected during the fade');
  release.fn();
  assert.equal(bus.disconnected, true);
  assert.ok(first.filter((n) => n.kind === 'osc' || n.kind === 'source').every((n) => n.stopped));
});

test('stopAmbience fades the current room and a second call is harmless', () => {
  ambience.playAmbience('data', 'midday');
  ambience.stopAmbience();
  assert.ok([...win.timers.values()].some((t) => t.ms === 900));
  const timers = win.timers.size;
  ambience.stopAmbience();
  assert.equal(win.timers.size, timers);
});

test('setAmbienceVolume targets 0.9 of the level on the output gain', () => {
  ambience.playAmbience('main', 'midday');
  ambience.setAmbienceVolume(0.5);
  assert.ok(outputGain, 'output gain captured');
  assert.ok(outputGain!.gain.ops.some((o) => o.startsWith('target:0.45@10/0.2')));
});

// ---- sfx -----------------------------------------------------------------------------------

test('playSfx is silent while muted (the default)', () => {
  assert.equal(usePortfolioStore.getState().muted, true);
  assert.doesNotThrow(() => sfx.playSfx('select'));
});

test('playSfx plays one variant at the effects level times its gain, with pitch jitter', () => {
  usePortfolioStore.setState({ muted: false });
  howlLog.length = 0;
  Math.random = () => 0; // first variant, lowest pitch
  sfx.playSfx('step');
  const ops = howlLog.map((e) => e.op);
  assert.deepEqual(ops, ['new', 'play', 'volume', 'rate']);
  assert.equal(howlLog[0]!.args[0], '/assets/audio/sfx/step-0.mp3');
  const [level, id] = howlLog[2]!.args as [number, number];
  assert.ok(Math.abs(level - 0.8 * 0.28) < 1e-9);
  assert.equal(id, howlLog[1]!.args[0]);
  assert.ok(Math.abs((howlLog[3]!.args[0] as number) - 0.94) < 1e-9);
});

test('effects without a gain entry play at the full effects volume, and Howls are cached', () => {
  howlLog.length = 0;
  Math.random = () => 0;
  sfx.playSfx('door-open');
  sfx.playSfx('door-open');
  assert.equal(howlLog.filter((e) => e.op === 'new').length, 1);
  assert.equal(howlLog.filter((e) => e.op === 'play').length, 2);
  assert.ok(Math.abs((howlLog.find((e) => e.op === 'volume')!.args[0] as number) - 0.8) < 1e-9);
});

test('playSfx is skipped when the effects volume is zero', () => {
  useAudioSettings.getState().setLevel('effects', 0);
  howlLog.length = 0;
  sfx.playSfx('trophy');
  assert.equal(howlLog.length, 0);
  useAudioSettings.getState().setLevel('effects', 0.8);
});

test('preloadSfx creates a Howl per distinct file', () => {
  howlLog.length = 0;
  sfx.preloadSfx();
  const created = howlLog.filter((e) => e.op === 'new').map((e) => e.args[0] as string);
  assert.ok(created.includes('/assets/audio/sfx/step-4.mp3'));
  assert.ok(created.every((src) => src.startsWith('/assets/audio/sfx/') && src.endsWith('.mp3')));
  assert.equal(new Set(created).size, created.length);
});
