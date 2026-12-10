import test from 'node:test';
import assert from 'node:assert/strict';
import { portfolioExperiences, portfolioProjects, portfolioSkills, portfolioTrophies } from '@portfolio/shared';
import { toExperienceRow, toProjectRow, toSkillRow, toTrophyRow } from '../src/lib/content-rows.js';

test('toProjectRow strips frontend-only keys and nulls optional urls', () => {
  const source = portfolioProjects[0]!;
  const row = toProjectRow({ ...source, githubUrl: undefined, liveUrl: undefined, thumbnail: undefined, gifDemo: undefined });
  for (const key of ['id', 'year', 'highlight', 'themes', 'demoUrl', 'gallery']) {
    assert.equal(key in row, false, key);
  }
  assert.equal(row.slug, source.slug);
  assert.equal(row.githubUrl, null);
  assert.equal(row.liveUrl, null);
  assert.equal(row.thumbnail, null);
  assert.equal(row.gifDemo, null);
});

test('toProjectRow keeps present urls', () => {
  const row = toProjectRow({ ...portfolioProjects[0]!, githubUrl: 'https://g.test', liveUrl: 'https://l.test', thumbnail: 't', gifDemo: 'g' });
  assert.deepEqual([row.githubUrl, row.liveUrl, row.thumbnail, row.gifDemo], ['https://g.test', 'https://l.test', 't', 'g']);
});

test('toProjectRow steps createdAt down one minute per index', () => {
  const first = toProjectRow(portfolioProjects[0]!, 0).createdAt.getTime();
  const third = toProjectRow(portfolioProjects[0]!, 2).createdAt.getTime();
  assert.equal(first - third, 2 * 60_000);
  assert.equal(toProjectRow(portfolioProjects[0]!).createdAt.getTime(), first);
});

test('toExperienceRow converts dates and handles an open end date', () => {
  const base = portfolioExperiences[0]!;
  const open = toExperienceRow({ ...base, startDate: '2024-01-01', endDate: null });
  assert.equal(open.startDate.toISOString(), '2024-01-01T00:00:00.000Z');
  assert.equal(open.endDate, null);
  assert.equal('id' in open, false);

  const closed = toExperienceRow({ ...base, endDate: '2025-02-03' });
  assert.equal(closed.endDate?.toISOString(), '2025-02-03T00:00:00.000Z');
});

test('toSkillRow drops the id and nulls a missing icon', () => {
  const skill = portfolioSkills[0]!;
  const row = toSkillRow({ ...skill, icon: undefined });
  assert.equal(row.icon, null);
  assert.equal('id' in row, false);
  assert.equal(toSkillRow({ ...skill, icon: 'ts' }).icon, 'ts');
});

test('toTrophyRow drops id and projects, nulls optionals and parses the date', () => {
  const trophy = portfolioTrophies[0]!;
  const row = toTrophyRow({ ...trophy, icon: undefined, proofUrl: undefined, projects: ['a'], dateEarned: '2025-05-06' });
  assert.equal('id' in row, false);
  assert.equal('projects' in row, false);
  assert.equal(row.icon, null);
  assert.equal(row.proofUrl, null);
  assert.equal(row.dateEarned.toISOString(), '2025-05-06T00:00:00.000Z');
  assert.equal(toTrophyRow({ ...trophy, icon: 'i', proofUrl: 'https://p.test' }).proofUrl, 'https://p.test');
});
