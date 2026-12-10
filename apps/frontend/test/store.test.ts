import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installWindow } from './helpers/stubs';

installWindow();
const { usePortfolioStore, originFromElement, originFromPoint } = await import('../src/lib/store');
const { rooms } = await import('../src/features/room/rooms');

const get = () => usePortfolioStore.getState();

beforeEach(() => {
  usePortfolioStore.setState({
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
    openedProject: null,
  });
});

test('initial state is the main room, muted, nothing open', () => {
  assert.equal(get().currentRoomId, 'main');
  assert.equal(get().muted, true);
  assert.equal(get().activeOverlay, null);
  assert.equal(get().openedProject, null);
});

test('setOverlay opens a panel and clears focus and any open project', () => {
  usePortfolioStore.setState({ focusedItem: 'x', openedProject: { slug: 'p', list: ['p'], origin: null } });
  get().setOverlay('about');
  assert.equal(get().activeOverlay, 'about');
  assert.equal(get().focusedItem, null);
  assert.equal(get().openedProject, null);
  assert.equal(get().currentRoomId, 'main');
});

test('setOverlay for a close-up in another room walks the player there', () => {
  get().setOverlay('trophies'); // lives in the archive
  assert.equal(get().activeOverlay, 'trophies');
  assert.equal(get().currentRoomId, 'archive');
  assert.deepEqual(get().playerPosition, rooms.archive.spawnPoint);
});

test('setOverlay for a close-up already in its room stays put', () => {
  get().setOverlay('bookshelf');
  assert.equal(get().currentRoomId, 'main');
  assert.deepEqual(get().playerPosition, [0, 0.45, 2.2]);
});

test('setOverlay(null) closes', () => {
  get().setOverlay('about');
  get().setOverlay(null);
  assert.equal(get().activeOverlay, null);
});

test('setRoom closes panels and moves to the room spawn point', () => {
  get().setOverlay('about');
  get().setRoom('backend');
  assert.equal(get().activeOverlay, null);
  assert.equal(get().currentRoomId, 'backend');
  assert.deepEqual(get().playerPosition, rooms.backend.spawnPoint);
});

test('setPlayerPosition stores the vector', () => {
  get().setPlayerPosition([1, 2, 3]);
  assert.deepEqual(get().playerPosition, [1, 2, 3]);
});

test('enterRoom defaults to the explorer mode', () => {
  get().enterRoom();
  assert.equal(get().enteredRoom, true);
  assert.equal(get().recruiterMode, false);
  assert.equal(get().activeOverlay, null);
});

test('enterRoom(true) is recruiter mode and opens the recruiter page', () => {
  get().enterRoom(true);
  assert.equal(get().recruiterMode, true);
  assert.equal(get().activeOverlay, 'recruiter');
});

test('closeOverlay clears overlay, focus and project', () => {
  usePortfolioStore.setState({ activeOverlay: 'goals', focusedItem: 'a', openedProject: { slug: 'p', list: [], origin: null } });
  get().closeOverlay();
  assert.equal(get().activeOverlay, null);
  assert.equal(get().focusedItem, null);
  assert.equal(get().openedProject, null);
});

test('setMuted marks audio as started; startAudio unmutes', () => {
  get().setMuted(true);
  assert.equal(get().audioStarted, true);
  assert.equal(get().muted, true);
  get().startAudio();
  assert.equal(get().muted, false);
});

test('track index, tutorial and focused item setters', () => {
  get().setCurrentTrackIndex(2);
  get().markTutorialSeen();
  get().setFocusedItem('trophy-1');
  assert.equal(get().currentTrackIndex, 2);
  assert.equal(get().tutorialSeen, true);
  assert.equal(get().focusedItem, 'trophy-1');
});

test('openProject defaults the list to the slug alone and the origin to null', () => {
  get().openProject('bodegas');
  assert.deepEqual(get().openedProject, { slug: 'bodegas', list: ['bodegas'], origin: null });
});

test('openProject keeps a given list and origin; an empty list falls back to the slug', () => {
  const origin = { x: 1, y: 2, width: 3, height: 4 };
  get().openProject('a', ['a', 'b'], origin);
  assert.deepEqual(get().openedProject, { slug: 'a', list: ['a', 'b'], origin });
  get().openProject('c', []);
  assert.deepEqual(get().openedProject?.list, ['c']);
});

test('setOpenedSlug walks to another project and drops the origin', () => {
  get().openProject('a', ['a', 'b'], { x: 0, y: 0, width: 1, height: 1 });
  get().setOpenedSlug('b');
  assert.deepEqual(get().openedProject, { slug: 'b', list: ['a', 'b'], origin: null });
});

test('setOpenedSlug is a no-op when no project is open', () => {
  get().setOpenedSlug('b');
  assert.equal(get().openedProject, null);
});

test('closeProject clears the project', () => {
  get().openProject('a');
  get().closeProject();
  assert.equal(get().openedProject, null);
});

test('originFromElement reads the bounding rect, or null without an element', () => {
  const el = { getBoundingClientRect: () => ({ x: 5, y: 6, width: 7, height: 8, top: 0 }) } as unknown as Element;
  assert.deepEqual(originFromElement(el), { x: 5, y: 6, width: 7, height: 8 });
  assert.equal(originFromElement(null), null);
  assert.equal(originFromElement(undefined), null);
});

test('originFromPoint centres a square on the point', () => {
  assert.deepEqual(originFromPoint(100, 50), { x: 40, y: -10, width: 120, height: 120 });
  assert.deepEqual(originFromPoint(10, 10, 20), { x: 0, y: 0, width: 20, height: 20 });
});
