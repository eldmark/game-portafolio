// Touch-joystick input shared by VirtualJoystick (writer) and Player (reader). Kept free of
// three.js imports so the landing page can load the joystick without the 3D bundle.

/** Analog input from the touch joystick, each axis in [-1, 1]. */
export const joystick = { x: 0, z: 0 };

export function setJoystickVector(x: number, z: number) {
  joystick.x = x;
  joystick.z = z;
}
