import { useRef, type PointerEvent } from 'react';
import { setJoystickVector } from './Player';

const RADIUS = 46; // px the knob can travel from the centre

/**
 * Analog thumb-stick for touch screens. Writes straight into the player's
 * input (no React state), so dragging never re-renders the page.
 */
export function VirtualJoystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<number | null>(null);

  function update(event: PointerEvent<HTMLDivElement>) {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    if (distance > RADIUS) {
      dx = (dx / distance) * RADIUS;
      dy = (dy / distance) * RADIUS;
    }
    if (knobRef.current) knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    // screen up = into the room (-z), like the arrow keys
    setJoystickVector(dx / RADIUS, dy / RADIUS);
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (pointerRef.current !== event.pointerId) return;
    pointerRef.current = null;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    baseRef.current?.classList.remove('is-active');
    setJoystickVector(0, 0);
  }

  return (
    <div
      aria-label="Movement joystick: drag to walk"
      className="joystick"
      onPointerCancel={release}
      onPointerDown={(event) => {
        if (pointerRef.current !== null) return;
        pointerRef.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        baseRef.current?.classList.add('is-active');
        update(event);
      }}
      onPointerMove={(event) => {
        if (pointerRef.current === event.pointerId) update(event);
      }}
      onPointerUp={release}
      ref={baseRef}
      role="application"
    >
      <div className="joystick-knob" ref={knobRef} />
    </div>
  );
}
