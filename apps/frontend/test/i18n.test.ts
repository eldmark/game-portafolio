import test from 'node:test';
import assert from 'node:assert/strict';
import {
  experiencesEs,
  portfolioExperiences,
  portfolioProjects,
  portfolioSkills,
  portfolioThemes,
  portfolioTrophies,
  projectsEs,
  skillsEs,
  themesEs,
  trophiesEs,
} from '@portfolio/shared';
import { en } from '../src/i18n/en.ts';
import { es } from '../src/i18n/es.ts';

function keysOf(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keysOf(child, prefix ? `${prefix}.${key}` : key));
}

/** {{placeholders}} and <tags> a translation must keep. */
function tokens(text: string) {
  return [...(text.match(/\{\{\w+\}\}|<\/?\w+>/g) ?? [])].sort();
}

function flatten(value: unknown, prefix = ''): [string, string][] {
  if (typeof value === 'string') return [[prefix, value]];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) => flatten(child, prefix ? `${prefix}.${key}` : key));
}

test('es and en UI resources have identical key sets', () => {
  assert.deepEqual(keysOf(es).sort(), keysOf(en).sort());
});

test('translations keep the placeholders of the English text', () => {
  const spanish = new Map(flatten(es));
  for (const [key, text] of flatten(en)) {
    assert.deepEqual(tokens(spanish.get(key) ?? ''), tokens(text), key);
  }
});

test('no translation is empty', () => {
  for (const [key, text] of flatten(es)) assert.ok(text.trim().length > 0, key);
});

test('every project has a Spanish entry with all its text fields', () => {
  for (const project of portfolioProjects) {
    const entry = projectsEs[project.slug];
    assert.ok(entry, `missing Spanish project ${project.slug}`);
    for (const field of ['title', 'highlight', 'description', 'architecture', 'stackReasoning'] as const) {
      assert.ok(entry[field], `${project.slug}.${field}`);
    }
    assert.equal(entry.challenges?.length, project.challenges.length, `${project.slug} challenges`);
    assert.equal(entry.gallery?.length ?? 0, project.gallery?.length ?? 0, `${project.slug} gallery alts`);
  }
});

test('every skill, theme, trophy and experience has a Spanish entry', () => {
  for (const skill of portfolioSkills) assert.ok(skillsEs[skill.id]?.name && skillsEs[skill.id]?.reasoning, skill.id);
  for (const theme of portfolioThemes) {
    const entry = themesEs[theme.id];
    assert.ok(entry?.room && entry.title && entry.tagline, theme.id);
    assert.equal(entry.skills?.length, theme.skills.length, `${theme.id} skill lines`);
  }
  for (const trophy of portfolioTrophies) assert.ok(trophiesEs[trophy.id]?.title && trophiesEs[trophy.id]?.description, trophy.id);
  for (const item of portfolioExperiences) assert.ok(experiencesEs[item.id]?.role && experiencesEs[item.id]?.description, item.id);
});

test('no Spanish entry points at content that no longer exists', () => {
  const slugs = new Set(portfolioProjects.map((p) => p.slug));
  for (const slug of Object.keys(projectsEs)) assert.ok(slugs.has(slug), slug);
  const ids = new Set([...portfolioSkills, ...portfolioTrophies, ...portfolioExperiences, ...portfolioThemes].map((i) => i.id));
  for (const id of [...Object.keys(skillsEs), ...Object.keys(trophiesEs), ...Object.keys(experiencesEs), ...Object.keys(themesEs)]) {
    assert.ok(ids.has(id), id);
  }
});
