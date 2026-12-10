import { Howl } from 'howler';
import { useAudioSettings } from '@/lib/audio-settings';
import { usePortfolioStore } from '@/lib/store';

// Kenney CC0 sounds, see public/assets/audio/sfx/LICENSE.txt
const sources = {
  'door-open': ['door-open'],
  'door-close': ['door-close'],
  'book-open': ['book-open'],
  'book-flip': ['book-flip'],
  'book-close': ['book-close'],
  trophy: ['trophy'],
  creak: ['creak'],
  'panel-open': ['panel-open'],
  'panel-close': ['panel-close'],
  select: ['select'],
  confirm: ['confirm'],
  step: ['step-0', 'step-1', 'step-2', 'step-3', 'step-4'],
} as const;

export type SfxName = keyof typeof sources;

/** Relative loudness of each effect before the visitor's effects volume. */
const gain: Partial<Record<SfxName, number>> = { step: 0.28, select: 0.5, 'panel-open': 0.5, 'panel-close': 0.45 };

const cache = new Map<string, Howl>();

function howl(file: string) {
  let sound = cache.get(file);
  if (!sound) {
    sound = new Howl({ src: [`/assets/audio/sfx/${file}.mp3`], preload: true });
    cache.set(file, sound);
  }
  return sound;
}

/** Plays a short effect, unless audio is muted. Variants and a little pitch jitter keep repeats from sounding canned. */
export function playSfx(name: SfxName) {
  if (usePortfolioStore.getState().muted) return;
  const level = useAudioSettings.getState().effects * (gain[name] ?? 1);
  if (level <= 0) return;
  const variants = sources[name];
  const file = variants[Math.floor(Math.random() * variants.length)]!;
  const sound = howl(file);
  const id = sound.play();
  sound.volume(level, id);
  sound.rate(0.94 + Math.random() * 0.12, id);
}

/** Warm the cache once audio is on, so the first door does not wait for the network. */
export function preloadSfx() {
  for (const variants of Object.values(sources)) for (const file of variants) howl(file);
}
