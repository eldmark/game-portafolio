import test from 'node:test';
import assert from 'node:assert/strict';
import { portfolioThemes } from '@portfolio/shared';
import { rooms, getRoomSpawnPoint } from '../src/features/room/rooms';
import { focusViews, getFocusView, closeUpThemes } from '../src/features/room/focus';
import { joystick, setJoystickVector } from '../src/features/room/input';
import { musicTracks, normalizeTrackIndex, getMusicTrack } from '../src/features/room/music-tracks';
import { room as palette } from '../src/features/room/props/palette';
import { backendFocus } from '../src/features/room/props/themes/BackendNas.focus';
import { consoleFocus } from '../src/features/room/props/themes/GameConsole.focus';
import { desktopFocus } from '../src/features/room/props/themes/LinuxDesktop.focus';
import { neuralFocus } from '../src/features/room/props/themes/NeuralLab.focus';
import { getNearestObject } from '../src/features/room/room-objects';

test('there is a room for main, archive and every CV theme', () => {
  const ids = Object.keys(rooms).sort();
  assert.deepEqual(ids, ['main', 'archive', ...portfolioThemes.map((t) => t.id)].sort());
  for (const [id, def] of Object.entries(rooms)) assert.equal(def.id, id);
});

test('every room spawn point is inside its own bounds and outside its colliders', () => {
  for (const def of Object.values(rooms)) {
    const [x, , z] = def.spawnPoint;
    assert.ok(x >= def.bounds.minX && x <= def.bounds.maxX, `${def.id} x`);
    assert.ok(z >= def.bounds.minZ && z <= def.bounds.maxZ, `${def.id} z`);
    for (const c of def.colliders) {
      assert.ok(!(x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ), `${def.id} spawn inside a collider`);
    }
  }
});

test('themed rooms share a layout: wall board, centerpiece and a hallway picker door', () => {
  for (const theme of portfolioThemes) {
    const def = rooms[theme.id];
    assert.equal(def.theme, theme.id);
    assert.equal(def.name, theme.room);
    const ids = def.objects.map((o) => o.id);
    assert.deepEqual(ids, [`${theme.id}-wall`, `${theme.id}-centerpiece`]);
    assert.equal(def.objects[1]!.overlay, theme.id === 'data' ? 'theme' : 'centerpiece');
    const door = def.doors[0]!;
    assert.equal(door.targetRoom, 'main');
    assert.equal(door.picker, true);
  }
});

test('object ids are unique inside each room, and doors go to existing rooms', () => {
  for (const def of Object.values(rooms)) {
    const ids = [...def.objects, ...def.doors].map((o) => o.id);
    assert.equal(new Set(ids).size, ids.length, def.id);
    for (const door of def.doors) assert.ok(door.targetRoom in rooms);
  }
});

test('the nearest object lookup works against real room data', () => {
  const main = rooms.main;
  const computer = main.objects.find((o) => o.id === 'computer')!;
  const [x, y, z] = computer.position;
  assert.equal(getNearestObject(main.objects, [x, y, z])?.id, 'computer');
});

test('getRoomSpawnPoint returns the room spawn, with a fallback for unknown ids', () => {
  assert.deepEqual(getRoomSpawnPoint('archive'), rooms.archive.spawnPoint);
  assert.deepEqual(getRoomSpawnPoint('nowhere' as never), [0, 0.45, 2.85]);
});

test('getFocusView is null without an overlay or for a non-close-up panel', () => {
  assert.equal(getFocusView(null, 'main'), null);
  assert.equal(getFocusView('about', 'main'), null);
});

test('getFocusView returns the furniture view only in its own room', () => {
  assert.equal(getFocusView('trophies', 'archive'), focusViews.trophies);
  assert.equal(getFocusView('trophies', 'main'), null);
  assert.equal(getFocusView('bookshelf', 'main'), focusViews.bookshelf);
});

test('close-up themes are the four centerpiece rooms; data opens the board', () => {
  assert.deepEqual([...closeUpThemes].sort(), ['ai', 'backend', 'fullstack', 'systems']);
  assert.equal(getFocusView('centerpiece', 'data'), null);
  assert.equal(getFocusView('centerpiece', 'main'), null);
});

test('centerpiece view is the focus target rotated by the corner yaw and moved to the spot', () => {
  const view = getFocusView('centerpiece', 'backend')!;
  const yaw = -0.35;
  const [lx, ly, lz] = backendFocus.target;
  assert.equal(view.room, 'backend');
  assert.deepEqual(view.fit, backendFocus.fit);
  assert.ok(Math.abs(view.target[0] - (2.0 + lx * Math.cos(yaw) + lz * Math.sin(yaw))) < 1e-9);
  assert.equal(view.target[1], ly);
  assert.ok(Math.abs(view.target[2] - (-1.6 - lx * Math.sin(yaw) + lz * Math.cos(yaw))) < 1e-9);
  // normal and right are orthogonal unit vectors in the floor plane
  const [nx, ny, nz] = view.normal;
  const [rx, ry, rz] = view.right;
  assert.equal(ny, 0);
  assert.equal(ry, 0);
  assert.ok(Math.abs(nx * rx + nz * rz) < 1e-9);
  assert.ok(Math.abs(Math.hypot(nx, nz) - 1) < 1e-9);
});

test('every theme focus has a positive fit and a target', () => {
  for (const f of [backendFocus, consoleFocus, desktopFocus, neuralFocus]) {
    assert.equal(f.target.length, 3);
    assert.ok(f.fit[0] > 0 && f.fit[1] > 0);
  }
  for (const theme of closeUpThemes) assert.ok(getFocusView('centerpiece', theme));
});

test('joystick vector is written through setJoystickVector', () => {
  setJoystickVector(0.5, -1);
  assert.deepEqual({ ...joystick }, { x: 0.5, z: -1 });
  setJoystickVector(0, 0);
  assert.deepEqual({ ...joystick }, { x: 0, z: 0 });
});

test('track index wraps in both directions', () => {
  const n = musicTracks.length;
  assert.equal(normalizeTrackIndex(0), 0);
  assert.equal(normalizeTrackIndex(n), 0);
  assert.equal(normalizeTrackIndex(n + 1), 1);
  assert.equal(normalizeTrackIndex(-1), n - 1);
  assert.equal(normalizeTrackIndex(-n - 1), n - 1);
});

test('getMusicTrack returns the wrapped track', () => {
  assert.equal(getMusicTrack(0), musicTracks[0]);
  assert.equal(getMusicTrack(-1), musicTracks[musicTracks.length - 1]);
  for (const track of musicTracks) assert.ok(track.src.startsWith('/assets/audio/') && track.title && track.artist);
});

test('palette values are 6-digit hex colours', () => {
  for (const [name, value] of Object.entries(palette)) assert.match(value, /^#[0-9A-F]{6}$/i, name);
});
