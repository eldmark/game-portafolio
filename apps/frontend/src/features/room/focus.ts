import type { RoomTheme } from '@portfolio/shared';
import type { OverlayType, RoomId } from '@/lib/store';
import { backendFocus } from './props/themes/BackendNas.focus';
import { consoleFocus } from './props/themes/GameConsole.focus';
import { desktopFocus } from './props/themes/LinuxDesktop.focus';
import { neuralFocus } from './props/themes/NeuralLab.focus';
import type { CenterpieceFocus } from './props/themes/types';

type Vec3 = [number, number, number];

/**
 * Panels that are a close look at a piece of furniture: instead of a modal over the room, the
 * camera walks up to the furniture and a light HUD sits over the scene.
 */
export type FocusView = {
  room: RoomId;
  /** where the camera looks: the furniture's front face, centred */
  target: Vec3;
  /** unit vector from the furniture towards the camera */
  normal: Vec3;
  /** screen-right in world space, to slide the furniture away from a side card */
  right: Vec3;
  /** furniture size to fit: [width, height] */
  fit: [number, number];
};

export const focusViews: Partial<Record<Exclude<OverlayType, null>, FocusView>> = {
  trophies: { room: 'archive', target: [3.0, 1.38, 1.2], normal: [-1, 0, 0], right: [0, 0, 1], fit: [1.95, 1.6] },
  bookshelf: { room: 'main', target: [3.7, 0.98, -1.16], normal: [-1, 0, 0], right: [0, 0, 1], fit: [1.7, 2.0] },
};

// Must match ThemeRoomProps: the centerpiece group sits here, turned by this yaw.
const CENTERPIECE_AT: Vec3 = [2.0, 0, -1.6];
const CENTERPIECE_YAW = -0.35;

const centerpieceFocus: Partial<Record<RoomTheme, CenterpieceFocus>> = {
  backend: backendFocus,
  fullstack: desktopFocus,
  systems: consoleFocus,
  ai: neuralFocus,
};

/** Rooms whose centerpiece opens as a close-up (the rest open the room's project board). */
export const closeUpThemes = Object.keys(centerpieceFocus) as RoomTheme[];

function centerpieceView(room: RoomTheme, focus: CenterpieceFocus): FocusView {
  const sin = Math.sin(CENTERPIECE_YAW);
  const cos = Math.cos(CENTERPIECE_YAW);
  const [lx, ly, lz] = focus.target;
  return {
    room,
    // local → world: rotate around Y by the yaw, then move to the centerpiece spot
    target: [CENTERPIECE_AT[0] + lx * cos + lz * sin, ly, CENTERPIECE_AT[2] - lx * sin + lz * cos],
    normal: [sin, 0, cos],
    right: [cos, 0, -sin],
    fit: focus.fit,
  };
}

export function getFocusView(overlay: OverlayType, roomId: RoomId): FocusView | null {
  if (!overlay) return null;
  if (overlay === 'centerpiece') {
    const focus = centerpieceFocus[roomId as RoomTheme];
    return focus ? centerpieceView(roomId as RoomTheme, focus) : null;
  }
  const view = focusViews[overlay];
  return view && view.room === roomId ? view : null;
}
