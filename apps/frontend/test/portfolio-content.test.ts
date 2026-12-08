import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { portfolioExperiences, portfolioProjects } from '@portfolio/shared';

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
