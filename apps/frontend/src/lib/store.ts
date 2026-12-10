import { create } from 'zustand';
import type { RoomTheme } from '@portfolio/shared';
import { focusViews } from '@/features/room/focus';
import { getRoomSpawnPoint } from '@/features/room/rooms';

export type RoomId = 'main' | 'archive' | RoomTheme;

export type OverlayType =
  | 'computer'
  | 'projects'
  | 'mailbox'
  | 'about'
  | 'bookshelf'
  | 'posters'
  | 'future'
  | 'settings'
  | 'recruiter'
  | 'switch'
  | 'goals'
  | 'trophies'
  | 'posts'
  | 'devlog'
  | 'rooms'
  | 'theme'
  | null;

type Vec3Tuple = [number, number, number];

type PortfolioState = {
  activeOverlay: OverlayType;
  currentRoomId: RoomId;
  playerPosition: Vec3Tuple;
  enteredRoom: boolean;
  recruiterMode: boolean;
  muted: boolean;
  audioStarted: boolean;
  currentTrackIndex: number;
  tutorialSeen: boolean;
  /** Item highlighted in a furniture close-up (a trophy id, a technology name). */
  focusedItem: string | null;
  setOverlay: (overlay: OverlayType) => void;
  setRoom: (roomId: RoomId) => void;
  setPlayerPosition: (position: Vec3Tuple) => void;
  enterRoom: (recruiterMode?: boolean) => void;
  closeOverlay: () => void;
  setMuted: (muted: boolean) => void;
  startAudio: () => void;
  setCurrentTrackIndex: (trackIndex: number) => void;
  markTutorialSeen: () => void;
  setFocusedItem: (item: string | null) => void;
  /** Opens the room's project board straight on one project (its carousel page). */
  openProject: (slug: string) => void;
};

export const usePortfolioStore = create<PortfolioState>((set) => ({
  activeOverlay: null,
  currentRoomId: 'main',
  playerPosition: [0, 0.45, 2.2],
  enteredRoom: false,
  recruiterMode: false,
  muted: true,
  audioStarted: false,
  currentTrackIndex: 0,
  tutorialSeen: false,
  focusedItem: null,
  setOverlay: (overlay) =>
    set((state) => {
      // furniture close-ups only exist in their own room: opening one elsewhere walks you there
      const home = overlay ? focusViews[overlay]?.room : undefined;
      if (home && home !== state.currentRoomId) {
        return { activeOverlay: overlay, focusedItem: null, currentRoomId: home, playerPosition: getRoomSpawnPoint(home) };
      }
      return { activeOverlay: overlay, focusedItem: null };
    }),
  setRoom: (roomId) =>
    set({
      activeOverlay: null,
      currentRoomId: roomId,
      playerPosition: getRoomSpawnPoint(roomId),
    }),
  setPlayerPosition: (playerPosition) => set({ playerPosition }),
  enterRoom: (recruiterMode = false) =>
    set({
      enteredRoom: true,
      recruiterMode,
      activeOverlay: recruiterMode ? 'recruiter' : null,
    }),
  closeOverlay: () => set({ activeOverlay: null, focusedItem: null }),
  setMuted: (muted) => set({ muted, audioStarted: true }),
  startAudio: () => set({ muted: false, audioStarted: true }),
  setCurrentTrackIndex: (currentTrackIndex) => set({ currentTrackIndex }),
  markTutorialSeen: () => set({ tutorialSeen: true }),
  setFocusedItem: (focusedItem) => set({ focusedItem }),
  openProject: (slug) => set({ activeOverlay: 'theme', focusedItem: slug }),
}));

// screenshot builds (`vite build --mode shots`) expose the store so scripts can drive the room
if (import.meta.env.MODE === 'shots') (window as unknown as { __store: unknown }).__store = usePortfolioStore;
