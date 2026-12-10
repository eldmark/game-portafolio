import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installWindow } from './helpers/stubs';

const win = installWindow();
const consent = await import('../src/lib/consent');
const { shouldPlayIntro, SEEN_KEY } = await import('../src/features/intro/intro-gate');
const { useAudioSettings } = await import('../src/lib/audio-settings');
const { useAuthStore } = await import('../src/lib/auth-store');
const { useCharacterStore } = await import('../src/lib/character-store');
const map = await import('../src/features/intro/guatemala-map');

beforeEach(() => {
  win.localStorage.clear();
  win.sessionStorage.clear();
  win.events.length = 0;
  win.reducedMotion = false;
});

test('getConsent is null until the visitor chooses', () => {
  assert.equal(consent.getConsent(), null);
});

test('getConsent reads the legacy "true" value as accepted', () => {
  win.localStorage.setItem('portfolio-terms-accepted', 'true');
  assert.equal(consent.getConsent(), 'accepted');
});

test('getConsent ignores unknown stored values', () => {
  win.localStorage.setItem('portfolio-terms-accepted', 'maybe');
  assert.equal(consent.getConsent(), null);
});

test('setConsent("accepted") persists, and notifies listeners', () => {
  consent.setConsent('accepted');
  assert.equal(win.localStorage.getItem('portfolio-terms-accepted'), 'true');
  assert.equal(consent.getConsent(), 'accepted');
  assert.deepEqual(win.events, ['portfolio-consent']);
});

test('setConsent("declined") also drops any session id', () => {
  win.localStorage.setItem('portfolio-session-id', 'abc');
  consent.setConsent('declined');
  assert.equal(consent.getConsent(), 'declined');
  assert.equal(consent.getStoredSessionId(), null);
});

test('accepting keeps an existing session id', () => {
  win.localStorage.setItem('portfolio-session-id', 'abc');
  consent.setConsent('accepted');
  assert.equal(consent.getStoredSessionId(), 'abc');
});

test('resetConsent forgets both the choice and the session id', () => {
  consent.setConsent('accepted');
  consent.getAnalyticsSessionId(() => 'sid');
  consent.resetConsent();
  assert.equal(consent.getConsent(), null);
  assert.equal(consent.getStoredSessionId(), null);
  assert.equal(win.events.at(-1), 'portfolio-consent');
});

test('getAnalyticsSessionId returns null without consent and never creates an id', () => {
  let created = 0;
  assert.equal(consent.getAnalyticsSessionId(() => (created++, 'x')), null);
  consent.setConsent('declined');
  assert.equal(consent.getAnalyticsSessionId(() => (created++, 'x')), null);
  assert.equal(created, 0);
});

test('getAnalyticsSessionId creates once, then reuses the stored id', () => {
  consent.setConsent('accepted');
  let created = 0;
  const create = () => `id-${++created}`;
  assert.equal(consent.getAnalyticsSessionId(create), 'id-1');
  assert.equal(consent.getAnalyticsSessionId(create), 'id-1');
  assert.equal(created, 1);
  assert.equal(consent.getStoredSessionId(), 'id-1');
});

test('shouldPlayIntro plays once per session', () => {
  assert.equal(shouldPlayIntro(), true);
  win.sessionStorage.setItem(SEEN_KEY, 'true');
  assert.equal(shouldPlayIntro(), false);
});

test('shouldPlayIntro is skipped for reduced motion', () => {
  win.reducedMotion = true;
  assert.equal(shouldPlayIntro(), false);
});

test('audio settings have defaults and clamp levels into 0..1', () => {
  const s = useAudioSettings.getState();
  assert.deepEqual([s.music, s.effects, s.ambience], [0.7, 0.8, 0.5]);
  s.setLevel('music', 3);
  assert.equal(useAudioSettings.getState().music, 1);
  s.setLevel('effects', -2);
  assert.equal(useAudioSettings.getState().effects, 0);
  s.setLevel('ambience', 0.25);
  assert.equal(useAudioSettings.getState().ambience, 0.25);
  assert.equal(useAudioSettings.getState().music, 1, 'other channels untouched');
});

test('audio settings persist to localStorage under their key', () => {
  useAudioSettings.getState().setLevel('ambience', 0.1);
  const saved = JSON.parse(win.localStorage.getItem('portfolio-audio')!);
  assert.equal(saved.state.ambience, 0.1);
});

test('auth store sets and clears credentials, persisted', () => {
  const user = { id: 'u1', email: 'a@b.c', name: null };
  useAuthStore.getState().setAuth('tok', user);
  assert.equal(useAuthStore.getState().token, 'tok');
  assert.deepEqual(JSON.parse(win.localStorage.getItem('portfolio-auth')!).state.user, user);
  useAuthStore.getState().logout();
  assert.equal(useAuthStore.getState().token, null);
  assert.equal(useAuthStore.getState().user, null);
});

test('character store trims and caps the name at 20 characters', () => {
  useCharacterStore.getState().setName('   Marco   ');
  assert.equal(useCharacterStore.getState().name, 'Marco');
  assert.equal(useCharacterStore.getState().hasSetName, true);
  useCharacterStore.getState().setName('x'.repeat(40));
  assert.equal(useCharacterStore.getState().name.length, 20);
});

test('guatemala map exports a closed path and neighbours inside the viewBox size', () => {
  assert.ok(map.guatemalaPath.startsWith('M') && map.guatemalaPath.endsWith('Z'));
  assert.ok(map.neighborPaths.length > 0);
  assert.ok(map.neighborPaths.every((n) => n.id && n.name && n.d.startsWith('M')));
  const [x, y] = map.guatemalaCity;
  assert.ok(x > 0 && x < map.MAP_WIDTH && y > 0 && y < map.MAP_HEIGHT);
});
