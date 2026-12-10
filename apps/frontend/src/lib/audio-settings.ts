import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AudioChannel = 'music' | 'effects' | 'ambience';

type AudioSettings = Record<AudioChannel, number> & {
  setLevel: (channel: AudioChannel, value: number) => void;
};

/** Volume per channel, 0..1, kept in this browser. Mute stays in the portfolio store. */
export const useAudioSettings = create<AudioSettings>()(
  persist(
    (set) => ({
      music: 0.7,
      effects: 0.8,
      ambience: 0.5,
      setLevel: (channel, value) => set({ [channel]: Math.min(1, Math.max(0, value)) } as Partial<AudioSettings>),
    }),
    { name: 'portfolio-audio' },
  ),
);
