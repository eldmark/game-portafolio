import test from 'node:test';
import assert from 'node:assert/strict';
import { paintSky } from '../src/features/room/props/sky';
import { seeded } from '../src/features/room/props/shared';

/** A recording CanvasRenderingContext2D. */
function fakeCtx() {
  const calls: Record<string, unknown[][]> = {};
  const stops: Array<[number, string]> = [];
  const record = (name: string) => (...args: unknown[]) => {
    (calls[name] ??= []).push(args);
    return undefined;
  };
  const gradient = { addColorStop: (at: number, color: string) => stops.push([at, color]) };
  const ctx = new Proxy(
    { fillStyle: '', globalAlpha: 1, alphaLog: [] as number[] } as Record<string, unknown>,
    {
      get(target, prop: string) {
        if (prop in target) return target[prop];
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return (...a: unknown[]) => (record(prop)(...a), gradient);
        return record(prop);
      },
      set(target, prop: string, value) {
        target[prop] = value;
        if (prop === 'globalAlpha') (target.alphaLog as number[]).push(value as number);
        return true;
      },
    },
  );
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, stops, raw: ctx as unknown as { alphaLog: number[]; globalAlpha: number } };
}

const count = (c: ReturnType<typeof fakeCtx>, name: string) => c.calls[name]?.length ?? 0;

test('every phase paints a full-size sky gradient first and ends at full alpha', () => {
  for (const phase of ['midday', 'sunset', 'dusk', 'night'] as const) {
    const c = fakeCtx();
    paintSky(c.ctx, 320, 200, phase);
    assert.deepEqual(c.calls.createLinearGradient![0], [0, 0, 0, 200], phase);
    assert.deepEqual(c.calls.fillRect![0], [0, 0, 320, 200], phase);
    assert.equal(c.raw.globalAlpha, 1, phase);
    assert.ok(c.stops.length >= 3, phase);
    assert.equal(c.stops[0]![0], 0);
    assert.equal(c.stops.at(-1)![0], 1);
  }
});

test('stars only come out at dusk and night, more of them at night', () => {
  const starRects = (phase: 'midday' | 'sunset' | 'dusk' | 'night') => {
    const c = fakeCtx();
    paintSky(c.ctx, 320, 200, phase);
    return c.raw.alphaLog.filter((a) => a !== 1).length;
  };
  assert.equal(starRects('midday'), 0);
  assert.equal(starRects('sunset'), 0);
  assert.equal(starRects('dusk'), 26);
  assert.equal(starRects('night'), 70);
});

test('dusk stars are dimmer and confined to the upper sky', () => {
  const night = fakeCtx();
  const dusk = fakeCtx();
  paintSky(night.ctx, 320, 200, 'night');
  paintSky(dusk.ctx, 320, 200, 'dusk');
  assert.ok(Math.max(...dusk.raw.alphaLog.filter((a) => a !== 1)) <= 0.7);
  const duskY = dusk.calls.fillRect!.slice(1).map((a) => a[1] as number);
  assert.ok(Math.max(...duskY) <= 200 * 0.45);
  const nightY = night.calls.fillRect!.slice(1).map((a) => a[1] as number);
  assert.ok(Math.max(...nightY) <= 200 * 0.75);
});

test('painting is deterministic', () => {
  const a = fakeCtx();
  const b = fakeCtx();
  paintSky(a.ctx, 256, 128, 'night');
  paintSky(b.ctx, 256, 128, 'night');
  assert.deepEqual(a.calls.fillRect, b.calls.fillRect);
});

test('midday has a sun, clouds and volcano smoke; night has a moon and no smoke', () => {
  const day = fakeCtx();
  const night = fakeCtx();
  paintSky(day.ctx, 320, 200, 'midday');
  paintSky(night.ctx, 320, 200, 'night');
  // sun disc (1) + 2 clouds x 4 puffs + 3 smoke puffs
  assert.equal(count(day, 'arc'), 1 + 8 + 3);
  // moon disc + the bite taken out of it
  assert.equal(count(night, 'arc'), 2);
  assert.equal(count(day, 'createRadialGradient'), 1);
});

test('sunset has a low sun and two clouds, and always draws the volcano ridge', () => {
  const c = fakeCtx();
  paintSky(c.ctx, 320, 200, 'sunset');
  assert.equal(count(c, 'arc'), 1 + 8);
  assert.equal(count(c, 'moveTo'), 1);
  assert.equal(count(c, 'lineTo'), 7);
  assert.equal(count(c, 'fill'), 1 + 8 + 1, 'sun, cloud puffs and ridge fills');
});

test('seeded produces a repeatable sequence in [0, 1)', () => {
  const a = seeded(42);
  const b = seeded(42);
  const seq = Array.from({ length: 50 }, () => a());
  assert.deepEqual(seq, Array.from({ length: 50 }, () => b()));
  assert.ok(seq.every((v) => v >= 0 && v < 1));
  assert.notDeepEqual(seq, Array.from({ length: 50 }, ((c) => () => c())(seeded(7))));
});
