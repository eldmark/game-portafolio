import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { portfolioExperiences, portfolioProjects, portfolioThemes, portfolioTrophies } from '@portfolio/shared';

const publicDir = fileURLToPath(new URL('../public', import.meta.url));

test('project slugs are unique', () => {
  const slugs = portfolioProjects.map((project) => project.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

test('recruiter page shows at most six featured projects', () => {
  const featured = portfolioProjects.filter((project) => project.featured);
  assert.ok(featured.length > 0 && featured.length <= 6, `${featured.length} featured`);
});

test('every project image or demo points at a bundled file', () => {
  for (const project of portfolioProjects) {
    for (const media of [project.thumbnail, project.gifDemo]) {
      if (!media) continue;
      assert.ok(existsSync(`${publicDir}${media}`), `${project.slug}: missing ${media}`);
    }
  }
});

test('experiences have a valid start before their end', () => {
  for (const experience of portfolioExperiences) {
    const start = Date.parse(experience.startDate);
    assert.ok(!Number.isNaN(start), experience.id);
    if (experience.endDate) assert.ok(Date.parse(experience.endDate) > start, experience.id);
  }
});

test('every project lives in at least one themed room, and every room has projects', () => {
  const themeIds = new Set(portfolioThemes.map((theme) => theme.id));
  for (const project of portfolioProjects) {
    assert.ok(project.themes.length > 0, `${project.slug} has no room`);
    for (const theme of project.themes) assert.ok(themeIds.has(theme), `${project.slug}: ${theme}`);
  }
  for (const theme of portfolioThemes) {
    const count = portfolioProjects.filter((project) => project.themes.includes(theme.id)).length;
    assert.ok(count >= 3, `${theme.id} has ${count} projects`);
  }
});

test('trophy titles are unique (the content sync matches on them)', () => {
  const titles = portfolioTrophies.map((trophy) => trophy.title);
  assert.equal(new Set(titles).size, titles.length);
});
