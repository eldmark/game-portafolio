export const SEEN_KEY = 'portfolio-intro-seen';

/** Once per browser session, never for people who asked the OS for less motion. */
export function shouldPlayIntro() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return window.sessionStorage.getItem(SEEN_KEY) !== 'true';
}
