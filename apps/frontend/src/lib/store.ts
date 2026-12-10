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
  | 'centerpiece'
  | null;

type Vec3Tuple = [number, number, number];

/** Screen rectangle a project page grows out of (the card, or the point clicked in 3D). */
export type OriginRect = { x: number; y: number; width: number; height: number };

/** A project open full screen, over whatever panel or close-up opened it. */
export type OpenedProject = { slug: string; list: string[]; origin: OriginRect | null };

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
  openedProject: OpenedProject | null;
  /**
   * Opens a project full screen on top of the current panel or close-up; arrows walk `list`
   * (defaults to the slug alone). `origin` is where the page grows from.
   */
  openProject: (slug: string, list?: string[], origin?: OriginRect | null) => void;
  setOpenedSlug: (slug: string) => void;
  closeProject: () => void;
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
        return { activeOverlay: overlay, focusedItem: null, openedProject: null, currentRoomId: home, playerPosition: getRoomSpawnPoint(home) };
      }
      return { activeOverlay: overlay, focusedItem: null, openedProject: null };
    }),
  setRoom: (roomId) =>
    set({
      activeOverlay: null,
      openedProject: null,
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
  closeOverlay: () => set({ activeOverlay: null, focusedItem: null, openedProject: null }),
  setMuted: (muted) => set({ muted, audioStarted: true }),
  startAudio: () => set({ muted: false, audioStarted: true }),
  setCurrentTrackIndex: (currentTrackIndex) => set({ currentTrackIndex }),
  markTutorialSeen: () => set({ tutorialSeen: true }),
  setFocusedItem: (focusedItem) => set({ focusedItem }),
  openedProject: null,
  openProject: (slug, list, origin = null) => set({ openedProject: { slug, list: list?.length ? list : [slug], origin } }),
  setOpenedSlug: (slug) => set((state) => (state.openedProject ? { openedProject: { ...state.openedProject, slug, origin: null } } : {})),
  closeProject: () => set({ openedProject: null }),
}));

// screenshot builds (`vite build --mode shots`) expose the store so scripts can drive the room
if (import.meta.env?.MODE === 'shots') (window as unknown as { __store: unknown }).__store = usePortfolioStore;

/** Origin rect for a page that grows out of a DOM element. */
export function originFromElement(element: Element | null | undefined): OriginRect | null {
  if (!element) return null;
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

/** Origin rect for a page that grows out of a point (a click on a 3D object). */
export function originFromPoint(clientX: number, clientY: number, size = 120): OriginRect {
  return { x: clientX - size / 2, y: clientY - size / 2, width: size, height: size };
}
