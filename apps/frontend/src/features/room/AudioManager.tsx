'use client';

import { useEffect, useRef } from 'react';
import { Howl } from 'howler';
import { useAudioSettings } from '@/lib/audio-settings';
import { usePortfolioStore, type OverlayType } from '@/lib/store';
import { useDayPhase } from '@/lib/time-of-day';
import { playAmbience, setAmbienceVolume, stopAmbience } from './ambience';
import { getMusicTrack, musicTracks, normalizeTrackIndex } from './music-tracks';
import { playSfx, preloadSfx, type SfxName } from './sfx';

/** Loudest the music gets at 100 %: it sits under the effects, not over them. */
const MUSIC_CEILING = 0.4;

const openSound: Partial<Record<Exclude<OverlayType, null>, SfxName>> = {
  bookshelf: 'book-open',
  trophies: 'trophy',
  mailbox: 'creak',
  rooms: 'door-open',
  theme: 'book-flip',
  projects: 'book-flip',
  posters: 'book-flip',
  goals: 'book-flip',
  posts: 'book-flip',
};

export function AudioManager() {
  const muted = usePortfolioStore((state) => state.muted);
  const currentTrackIndex = usePortfolioStore((state) => state.currentTrackIndex);
  const setCurrentTrackIndex = usePortfolioStore((state) => state.setCurrentTrackIndex);
  const currentRoomId = usePortfolioStore((state) => state.currentRoomId);
  const musicLevel = useAudioSettings((state) => state.music);
  const ambienceLevel = useAudioSettings((state) => state.ambience);
  const phase = useDayPhase();
  const soundRef = useRef<Howl | null>(null);
  const mutedRef = useRef(muted);
  const musicLevelRef = useRef(musicLevel);
  const trackIndex = normalizeTrackIndex(currentTrackIndex);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    musicLevelRef.current = musicLevel;
    soundRef.current?.volume(musicLevel * MUSIC_CEILING);
  }, [musicLevel]);

  useEffect(() => {
    const sound = new Howl({
      src: [getMusicTrack(trackIndex).src],
      volume: musicLevelRef.current * MUSIC_CEILING,
      html5: true,
      preload: true,
      onend: () => setCurrentTrackIndex((trackIndex + 1) % musicTracks.length),
    });

    soundRef.current = sound;

    if (!mutedRef.current) {
      sound.play();
    }

    return () => {
      sound.stop();
      sound.unload();
      if (soundRef.current === sound) {
        soundRef.current = null;
      }
    };
  }, [setCurrentTrackIndex, trackIndex]);

  useEffect(() => {
    const sound = soundRef.current;

    if (!sound) return;

    if (muted) {
      sound.pause();
      return;
    }

    if (!sound.playing()) {
      sound.play();
    }
  }, [muted]);

  // effects: panels opening and closing, doors between rooms
  useEffect(() => {
    if (!muted) preloadSfx();
  }, [muted]);

  useEffect(
    () =>
      usePortfolioStore.subscribe((state, previous) => {
        if (state.currentRoomId !== previous.currentRoomId) {
          playSfx('door-close');
          return;
        }
        if (state.activeOverlay === previous.activeOverlay) return;
        if (state.activeOverlay) {
          playSfx(openSound[state.activeOverlay] ?? 'panel-open');
        } else if (previous.activeOverlay) {
          playSfx(previous.activeOverlay === 'bookshelf' ? 'book-close' : 'panel-close');
        }
      }),
    [],
  );

  // room tone, per room and time of day
  useEffect(() => {
    if (muted) {
      stopAmbience();
      return;
    }
    playAmbience(currentRoomId, phase);
  }, [currentRoomId, muted, phase]);

  useEffect(() => {
    setAmbienceVolume(ambienceLevel);
  }, [ambienceLevel, muted, currentRoomId]);

  useEffect(() => () => stopAmbience(), []);

  return null;
}
