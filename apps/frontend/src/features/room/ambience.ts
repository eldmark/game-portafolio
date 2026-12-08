import { Howler } from 'howler';
import type { RoomId } from '@/lib/store';
import type { DayPhase } from '@/lib/time-of-day';

/**
 * Room tone made with WebAudio instead of recordings: filtered noise plus a few quiet tones.
 * Nothing to download, and every room can sound a little different.
 */
type Preset = {
  /** brown-noise bed */
  noise: number;
  lowpass: number;
  /** steady tones: [frequency, gain, type] */
  tones?: [number, number, OscillatorType][];
  /** slow swell on the tones, in Hz */
  swell?: number;
};

const presets: Record<RoomId, Preset> = {
  main: { noise: 0.035, lowpass: 380 },
  archive: { noise: 0.03, lowpass: 300 },
  backend: { noise: 0.1, lowpass: 1100, tones: [[120, 0.018, 'sine'], [240, 0.007, 'sine']] }, // server fans
  fullstack: { noise: 0.04, lowpass: 500 },
  systems: { noise: 0.04, lowpass: 420, tones: [[60, 0.012, 'sawtooth']] }, // bench supply hum
  ai: { noise: 0.03, lowpass: 360, tones: [[220, 0.01, 'sine'], [329.6, 0.007, 'sine']], swell: 0.08 },
  data: { noise: 0.045, lowpass: 650 },
};

let ctx: AudioContext | null = null;
let output: GainNode | null = null;
let current: { stop: () => void } | null = null;
let noiseBuffer: AudioBuffer | null = null;

function context() {
  ctx ??= Howler.ctx ?? new AudioContext();
  if (!output) {
    output = ctx.createGain();
    output.gain.value = 0;
    output.connect(ctx.destination);
  }
  return ctx;
}

function brownNoise(audio: AudioContext) {
  if (noiseBuffer) return noiseBuffer;
  const length = audio.sampleRate * 4;
  noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  return noiseBuffer;
}

function crickets(audio: AudioContext, destination: AudioNode) {
  // a chirping insect: a high tone gated in short bursts, now and then
  const tone = audio.createOscillator();
  tone.frequency.value = 4400;
  const gate = audio.createGain();
  gate.gain.value = 0;
  tone.connect(gate).connect(destination);
  tone.start();
  let timer = 0;
  const chirp = () => {
    const t = audio.currentTime;
    for (let i = 0; i < 3; i += 1) {
      gate.gain.setValueAtTime(0.006, t + i * 0.07);
      gate.gain.setValueAtTime(0, t + i * 0.07 + 0.035);
    }
    timer = window.setTimeout(chirp, 900 + Math.random() * 2600);
  };
  chirp();
  return () => {
    window.clearTimeout(timer);
    tone.stop();
  };
}

/** Starts the ambience for a room, crossfading from the previous one. */
export function playAmbience(roomId: RoomId, phase: DayPhase) {
  const audio = context();
  if (audio.state === 'suspended') void audio.resume();
  current?.stop();
  const preset = presets[roomId];
  const bus = audio.createGain();
  bus.gain.value = 0;
  bus.gain.linearRampToValueAtTime(1, audio.currentTime + 1.5);
  bus.connect(output!);
  const stops: (() => void)[] = [];

  const noise = audio.createBufferSource();
  noise.buffer = brownNoise(audio);
  noise.loop = true;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = preset.lowpass;
  const noiseGain = audio.createGain();
  noiseGain.gain.value = preset.noise;
  noise.connect(filter).connect(noiseGain).connect(bus);
  noise.start();
  stops.push(() => noise.stop());

  const toneBus = audio.createGain();
  toneBus.gain.value = 1;
  toneBus.connect(bus);
  if (preset.swell) {
    const lfo = audio.createOscillator();
    lfo.frequency.value = preset.swell;
    const depth = audio.createGain();
    depth.gain.value = 0.6;
    lfo.connect(depth).connect(toneBus.gain);
    lfo.start();
    stops.push(() => lfo.stop());
  }
  for (const [frequency, level, type] of preset.tones ?? []) {
    const tone = audio.createOscillator();
    tone.type = type;
    tone.frequency.value = frequency;
    const toneGain = audio.createGain();
    toneGain.gain.value = level;
    tone.connect(toneGain).connect(toneBus);
    tone.start();
    stops.push(() => tone.stop());
  }
  if (roomId === 'main' && (phase === 'night' || phase === 'dusk')) stops.push(crickets(audio, bus));

  const handle = {
    stop: () => {
      const t = audio.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + 0.8);
      window.setTimeout(() => {
        stops.forEach((stop) => stop());
        bus.disconnect();
      }, 900);
    },
  };
  current = handle;
}

export function stopAmbience() {
  current?.stop();
  current = null;
}

export function setAmbienceVolume(level: number) {
  if (!ctx || !output) return;
  output.gain.setTargetAtTime(level * 0.9, ctx.currentTime, 0.2);
}
