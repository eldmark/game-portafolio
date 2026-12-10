import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { installWindow } from './helpers/stubs';

// Server rendering runs hooks' initial state but never their effects, so these tests pin what a
// visitor sees before (or without) the API: the bundled fallback content, flagged as loading.
installWindow();
const { usePortfolioData } = await import('../src/lib/usePortfolioData');
const { useBlogData } = await import('../src/lib/useBlogData');
const { useGoalsAndTrophies } = await import('../src/lib/useGoalsAndTrophies');
const { useDayPhase, getDayPhase } = await import('../src/lib/time-of-day');
const fallback = await import('../src/lib/portfolio-fallback');

function renderHook<T>(hook: () => T): T {
  let result!: T;
  renderToString(createElement(() => ((result = hook()), null)));
  return result;
}

test('usePortfolioData starts on the fallback CV content, loading', () => {
  const state = renderHook(usePortfolioData);
  assert.equal(state.projects, fallback.fallbackProjects);
  assert.equal(state.skills, fallback.fallbackSkills);
  assert.equal(state.experiences, fallback.fallbackExperiences);
  assert.deepEqual([state.loading, state.error, state.usingFallback], [true, null, true]);
});

test('useBlogData starts on the fallback posts and devlog, loading', () => {
  const state = renderHook(useBlogData);
  assert.equal(state.posts, fallback.fallbackPosts);
  assert.equal(state.devlog, fallback.fallbackDevlog);
  assert.deepEqual([state.loading, state.error, state.usingFallback], [true, null, true]);
});

test('useGoalsAndTrophies starts on the fallback goals and trophies, loading', () => {
  const state = renderHook(useGoalsAndTrophies);
  assert.equal(state.goals, fallback.fallbackGoals);
  assert.equal(state.trophies, fallback.fallbackTrophies);
  assert.deepEqual([state.loading, state.error, state.usingFallback], [true, null, true]);
});

test('useDayPhase starts on the phase of the visitor clock', () => {
  assert.equal(renderHook(useDayPhase), getDayPhase());
});
