import type { OverlayType, RoomId } from '@/lib/store';

type Vec3 = [number, number, number];

/**
 * Panels that are a close look at a piece of furniture: instead of a modal over the room, the
 * camera walks up to the furniture and the panel docks beside it. `side` shifts the view so
 * the furniture is not hidden under the docked panel (desktop: panel on the right).
 */
export type FocusView = {
  room: RoomId;
  /** where the camera looks: the furniture's front face, centred */
  target: Vec3;
  /** unit vector from the furniture towards the camera */
  normal: Vec3;
  /** screen-right in world space, to slide the furniture left of the docked panel */
  right: Vec3;
  /** furniture size to fit: [width, height] */
  fit: [number, number];
};

export const focusViews: Partial<Record<Exclude<OverlayType, null>, FocusView>> = {
  trophies: { room: 'archive', target: [3.0, 1.38, 1.2], normal: [-1, 0, 0], right: [0, 0, 1], fit: [1.95, 1.6] },
  bookshelf: { room: 'main', target: [3.7, 0.98, -1.16], normal: [-1, 0, 0], right: [0, 0, 1], fit: [1.7, 2.0] },
};

export function getFocusView(overlay: OverlayType, roomId: RoomId): FocusView | null {
  if (!overlay) return null;
  const view = focusViews[overlay];
  return view && view.room === roomId ? view : null;
}
