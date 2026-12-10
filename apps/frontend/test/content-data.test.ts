import test from 'node:test';
import assert from 'node:assert/strict';
import { getDayPhase, windowLight } from '../src/lib/time-of-day';
import { BOOK, READING_FIT, skillBooks } from '../src/lib/bookshelf';
import * as fallback from '../src/lib/portfolio-fallback';
import { ALL_MOVES, OPPONENTS, EFFECTIVENESS } from '../src/features/pokemon/lib/data';
import { portfolioSkills, portfolioProjects } from '@portfolio/shared';

const at = (h: number, m = 0) => new Date(2026, 0, 1, h, m);

test('getDayPhase maps the visitor clock to the four sky looks', () => {
  assert.equal(getDayPhase(at(0)), 'night');
  assert.equal(getDayPhase(at(5, 29)), 'night');
  assert.equal(getDayPhase(at(5, 30)), 'sunset'); // sunrise borrows the sunset palette
  assert.equal(getDayPhase(at(6, 59)), 'sunset');
  assert.equal(getDayPhase(at(7)), 'midday');
  assert.equal(getDayPhase(at(16, 29)), 'midday');
  assert.equal(getDayPhase(at(16, 30)), 'sunset');
  assert.equal(getDayPhase(at(18, 14)), 'sunset');
  assert.equal(getDayPhase(at(18, 15)), 'dusk');
  assert.equal(getDayPhase(at(19, 29)), 'dusk');
  assert.equal(getDayPhase(at(19, 30)), 'night');
  assert.equal(getDayPhase(at(23, 59)), 'night');
});

test('getDayPhase defaults to now and returns a known phase', () => {
  assert.ok(['midday', 'sunset', 'dusk', 'night'].includes(getDayPhase()));
});

test('every phase has a hex window light with positive intensity', () => {
  for (const light of Object.values(windowLight)) {
    assert.match(light.color, /^#[0-9A-F]{6}$/i);
    assert.ok(light.intensity > 0);
  }
  assert.deepEqual(Object.keys(windowLight).sort(), ['dusk', 'midday', 'night', 'sunset']);
});

test('skill books mirror the CV skills in order with cycling cloth colours', () => {
  assert.equal(skillBooks.length, portfolioSkills.length);
  skillBooks.forEach((book, i) => {
    const skill = portfolioSkills[i]!;
    assert.equal(book.id, skill.id);
    assert.equal(book.title, skill.name);
    assert.deepEqual(book.techs, skill.appliedIn);
    assert.match(book.color, /^#[0-9A-F]{6}$/i);
  });
  if (skillBooks.length > 8) assert.equal(skillBooks[8]!.color, skillBooks[0]!.color);
});

test('reading fit aspect is two covers wide over the book height', () => {
  assert.ok(Math.abs(READING_FIT.aspect - (2 * BOOK.W) / BOOK.H) < 1e-12);
});

test('fallback content mirrors the shared CV content', () => {
  assert.equal(fallback.fallbackProjects.length, portfolioProjects.length);
  for (const p of fallback.fallbackProjects) {
    assert.deepEqual(p.media, []);
    assert.equal('year' in p, false);
    assert.equal('gallery' in p, false);
  }
  assert.equal(fallback.fallbackSkills, portfolioSkills);
});

test('Spanish overlays only override translatable profile fields', () => {
  for (const key of Object.keys(fallback.aboutProfileEs)) assert.ok(key in fallback.aboutProfile);
  assert.ok(!('name' in fallback.aboutProfileEs) && !('email' in fallback.aboutProfileEs));
  assert.equal(fallback.futureIdeas.length, fallback.futureIdeasEs.length);
});

test('every fallback goal has a Spanish translation and a known category', () => {
  for (const goal of fallback.fallbackGoals) {
    assert.ok(fallback.goalsEs[goal.id], `goal ${goal.id}`);
    assert.ok(fallback.goalCategoriesEs[goal.category], `category ${goal.category}`);
  }
});

test('every fallback post has a Spanish translation, and posts/devlog are well formed', () => {
  for (const post of fallback.fallbackPosts) {
    assert.ok(fallback.postsEs[post.id], `post ${post.id}`);
    assert.ok(post.title && post.body);
  }
  assert.ok(fallback.fallbackDevlog.length > 0);
  for (const entry of fallback.fallbackDevlog) assert.ok(entry.id);
  assert.equal(fallback.fallbackTrophies.length > 0, true);
  assert.equal(fallback.fallbackExperiences.length > 0, true);
});

test('interview moves have unique ids and pp within max', () => {
  assert.equal(new Set(ALL_MOVES.map((m) => m.id)).size, ALL_MOVES.length);
  for (const m of ALL_MOVES) {
    assert.ok(m.pp > 0 && m.pp <= m.maxPp, m.id);
    assert.ok(m.power >= 0, m.id);
  }
});

test('opponents have unique ids, moves, and a type table for their tag', () => {
  assert.equal(new Set(OPPONENTS.map((o) => o.id)).size, OPPONENTS.length);
  for (const o of OPPONENTS) {
    assert.ok(o.hp > 0 && o.moves.length > 0, o.id);
    if (o.typeTag) assert.ok(EFFECTIVENESS[o.typeTag], `${o.id} tag ${o.typeTag}`);
  }
});

test('every effectiveness table covers the same move types with positive multipliers', () => {
  const tables = Object.values(EFFECTIVENESS);
  const types = Object.keys(tables[0]!).sort();
  for (const table of tables) {
    assert.deepEqual(Object.keys(table).sort(), types);
    for (const v of Object.values(table)) assert.ok(v > 0);
  }
  for (const m of ALL_MOVES) assert.ok(types.includes(m.type), `move type ${m.type}`);
});
