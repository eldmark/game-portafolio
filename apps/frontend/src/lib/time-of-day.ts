import { useEffect, useState } from 'react';

/** What the window shows, from the visitor's own clock. Sunrise borrows the sunset palette. */
export type DayPhase = 'midday' | 'sunset' | 'dusk' | 'night';

export function getDayPhase(date = new Date()): DayPhase {
  const hour = date.getHours() + date.getMinutes() / 60;
  if (hour >= 5.5 && hour < 7) return 'sunset'; // sunrise
  if (hour >= 7 && hour < 16.5) return 'midday';
  if (hour >= 16.5 && hour < 18.25) return 'sunset';
  if (hour >= 18.25 && hour < 19.5) return 'dusk';
  return 'night';
}

/** Light that comes in through the window for each phase. */
export const windowLight: Record<DayPhase, { color: string; intensity: number }> = {
  midday: { color: '#FFF4DE', intensity: 1.6 },
  sunset: { color: '#FF9E5E', intensity: 1.35 },
  dusk: { color: '#B98BD6', intensity: 1.0 },
  night: { color: '#8DB2F0', intensity: 1.1 },
};

/** Re-checks the clock every minute so a long visit sees the sky change. */
export function useDayPhase() {
  const [phase, setPhase] = useState(getDayPhase);
  useEffect(() => {
    const timer = window.setInterval(() => setPhase(getDayPhase()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return phase;
}
