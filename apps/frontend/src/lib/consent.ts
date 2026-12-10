// Analytics consent, kept in localStorage. 'true' is the value older versions wrote for
// "accepted", so returning visitors are not asked again.
const CONSENT_KEY = 'portfolio-terms-accepted';
const SESSION_KEY = 'portfolio-session-id';

export type Consent = 'accepted' | 'declined' | null;

export function getConsent(): Consent {
  if (typeof window === 'undefined') return null;
  const value = window.localStorage.getItem(CONSENT_KEY);
  if (value === 'true') return 'accepted';
  if (value === 'declined') return 'declined';
  return null;
}

export function setConsent(consent: Exclude<Consent, null>) {
  window.localStorage.setItem(CONSENT_KEY, consent === 'accepted' ? 'true' : 'declined');
  if (consent === 'declined') window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event('portfolio-consent'));
}

/** Forget the choice and the session id, so the next visit asks again. */
export function resetConsent() {
  window.localStorage.removeItem(CONSENT_KEY);
  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event('portfolio-consent'));
}

/** The analytics session id, created only once the visitor has accepted. */
export function getAnalyticsSessionId(create: () => string): string | null {
  if (getConsent() !== 'accepted') return null;
  const existing = window.localStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const id = create();
  window.localStorage.setItem(SESSION_KEY, id);
  return id;
}

export function getStoredSessionId() {
  return typeof window === 'undefined' ? null : window.localStorage.getItem(SESSION_KEY);
}
