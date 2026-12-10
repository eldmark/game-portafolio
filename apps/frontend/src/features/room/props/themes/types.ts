/**
 * Where the camera frames a centerpiece in its close-up, in the centerpiece's own space
 * (origin on the floor under it, +z towards the room, before the corner yaw).
 */
export type CenterpieceFocus = {
  /** point the camera looks at: the centre of the interactive face */
  target: [number, number, number];
  /** [width, height] in metres that must fit on screen */
  fit: [number, number];
};
