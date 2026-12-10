import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { installWindow } from './helpers/stubs';

const win = installWindow();
const g = globalThis as Record<string, unknown>;
Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-US' }, configurable: true, writable: true });
g.document = { documentElement: { lang: '' } };

const { detectLang, setLang, useLang, i18n, LANG_KEY, languages } = await import('../src/i18n/index');
const { localizer, useLocalized } = await import('../src/i18n/useLocalized');
const shared = await import('@portfolio/shared');
const fallback = await import('../src/lib/portfolio-fallback');

const setBrowser = (language: string | undefined) => {
  (globalThis.navigator as unknown as { language?: string }).language = language;
};

beforeEach(() => {
  win.localStorage.clear();
  setBrowser('en-US');
});

test('detectLang defaults to English', () => {
  assert.equal(detectLang(), 'en');
});

test('detectLang follows any es-* browser language', () => {
  setBrowser('es-GT');
  assert.equal(detectLang(), 'es');
  setBrowser('ES');
  assert.equal(detectLang(), 'es');
  setBrowser('fr-FR');
  assert.equal(detectLang(), 'en');
  setBrowser(undefined);
  assert.equal(detectLang(), 'en');
});

test('a saved choice wins over the browser, and junk values are ignored', () => {
  setBrowser('es-GT');
  win.localStorage.setItem(LANG_KEY, 'en');
  assert.equal(detectLang(), 'en');
  win.localStorage.setItem(LANG_KEY, 'klingon');
  assert.equal(detectLang(), 'es');
});

test('detectLang survives blocked storage', () => {
  setBrowser('es-MX');
  const blocked = { getItem: () => { throw new Error('denied'); } };
  const saved = win.localStorage;
  (win as unknown as { localStorage: unknown }).localStorage = blocked;
  try {
    assert.equal(detectLang(), 'es');
  } finally {
    win.localStorage = saved;
  }
});

test('setLang switches i18next, updates <html lang> and persists the choice', async () => {
  setLang('es');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(i18n.language, 'es');
  assert.equal((g.document as { documentElement: { lang: string } }).documentElement.lang, 'es');
  assert.equal(win.localStorage.getItem(LANG_KEY), 'es');
  assert.equal(i18n.t('nav.about', { defaultValue: 'x' }) !== undefined, true);
  setLang('en');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(i18n.language, 'en');
});

test('setLang still applies when storage throws', async () => {
  const saved = win.localStorage;
  (win as unknown as { localStorage: unknown }).localStorage = { setItem: () => { throw new Error('full'); } };
  try {
    setLang('es');
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(i18n.language, 'es');
  } finally {
    win.localStorage = saved;
    setLang('en');
    await new Promise((r) => setTimeout(r, 0));
  }
});

test('languages lists en and es', () => {
  assert.deepEqual(languages, ['en', 'es']);
});

test('useLang reflects the active language during render', async () => {
  const Probe = () => createElement('span', null, useLang());
  assert.match(renderToString(createElement(Probe)), />en</);
  setLang('es');
  await new Promise((r) => setTimeout(r, 0));
  assert.match(renderToString(createElement(Probe)), />es</);
  setLang('en');
  await new Promise((r) => setTimeout(r, 0));
});

// ---- localizer -----------------------------------------------------------------------------

const en = localizer('en');
const es = localizer('es');
const project = shared.portfolioProjects[0]!;
const projectEs = shared.projectsEs[project.slug];

test('English localizer returns the original objects untouched', () => {
  assert.equal(en.project(project), project);
  assert.equal(en.skill(shared.portfolioSkills[0]!), shared.portfolioSkills[0]);
  assert.equal(en.about, fallback.aboutProfile);
  assert.equal(en.futureIdeas, fallback.futureIdeas);
  assert.equal(en.theme(shared.portfolioThemes[0]!), shared.portfolioThemes[0]);
});

test('Spanish project overlay replaces translated fields and keeps the rest', () => {
  const out = es.project(project);
  assert.equal(out.slug, project.slug);
  if (projectEs?.title) assert.equal((out as typeof project).title, projectEs.title);
  assert.notEqual(out, project);
});

test('a project without a translation is returned as-is in content', () => {
  const unknown = { slug: 'nope', title: 'T' };
  assert.deepEqual(es.project(unknown), unknown);
});

test('extra() returns the shared presentation content, localized, or undefined for unknown slugs', () => {
  assert.equal(en.extra(project.slug), project);
  assert.equal(en.extra('missing'), undefined);
  assert.equal(es.extra('missing'), undefined);
  const out = es.extra(project.slug)!;
  assert.equal(out.slug, project.slug);
  assert.equal(out.highlight, projectEs?.highlight ?? project.highlight);
  if (project.gallery) assert.equal(out.gallery!.length, project.gallery.length);
});

test('theme() translates room, title and tagline, and per-skill labels by index', () => {
  const theme = shared.portfolioThemes[0]!;
  const t = shared.themesEs[theme.id];
  const out = es.theme(theme);
  assert.equal(out.id, theme.id);
  assert.equal(out.skills.length, theme.skills.length);
  if (t?.title) assert.equal(out.title, t.title);
  if (t?.skills) out.skills.forEach((line, i) => assert.equal(line.label, t.skills![i]?.label ?? theme.skills[i]!.label));
});

test('theme() without a translation entry is unchanged', () => {
  const fake = { ...shared.portfolioThemes[0]!, id: 'ghost' } as never;
  assert.deepEqual(es.theme(fake), fake);
});

test('skill() matches by id, or by English name when the API uses other ids', () => {
  const skill = shared.portfolioSkills[0]!;
  const byId = es.skill({ id: skill.id, name: skill.name });
  const byName = es.skill({ id: 'api-generated-id', name: skill.name });
  assert.equal(byName.name, byId.name);
  const unknown = { id: 'zzz', name: 'Unknown thing' };
  assert.deepEqual(es.skill(unknown), unknown);
});

test('trophy() and experience() resolve by id or by English text', () => {
  const trophy = shared.portfolioTrophies[0]!;
  const viaId = es.trophy({ id: trophy.id, title: trophy.title });
  const viaTitle = es.trophy({ id: 'other', title: trophy.title });
  assert.equal(viaTitle.title, viaId.title);
  const exp = shared.portfolioExperiences[0]!;
  const eId = es.experience({ id: exp.id, company: exp.company, role: exp.role });
  const eRole = es.experience({ id: 'other', company: exp.company, role: exp.role });
  assert.equal(eRole.role, eId.role);
  const nothing = { id: 'q', company: 'Nope', role: 'Nothing' };
  assert.deepEqual(es.experience(nothing), nothing);
  assert.deepEqual(es.trophy({ id: 'q', title: 'Nope' }), { id: 'q', title: 'Nope' });
});

test('skillBook() renames title/reasoning in Spanish only', () => {
  const skill = shared.portfolioSkills[0]!;
  const book = { id: skill.id, title: skill.name, reasoning: skill.reasoning };
  assert.equal(en.skillBook(book), book);
  const out = es.skillBook(book);
  const t = shared.skillsEs[skill.id];
  assert.equal(out.title, t?.name ?? book.title);
  const orphan = { id: 'x', title: 'Unknown', reasoning: 'r' };
  assert.equal(es.skillBook(orphan), orphan);
});

test('goal() translates title, description and category in Spanish', () => {
  const goal = fallback.fallbackGoals[0]!;
  assert.equal(en.goal(goal), goal);
  const out = es.goal(goal);
  assert.equal(out.title, fallback.goalsEs[goal.id]!.title);
  assert.equal(out.category, fallback.goalCategoriesEs[goal.category]);
  const custom = { ...goal, id: 'custom', category: 'Whatever' };
  assert.equal(es.goal(custom).category, 'Whatever');
});

test('post() translates known posts only', () => {
  const post = fallback.fallbackPosts[0]!;
  assert.equal(en.post(post), post);
  assert.equal(es.post(post).title, fallback.postsEs[post.id]!.title);
  const other = { ...post, id: 'nope' };
  assert.equal(es.post(other), other);
});

test('about and futureIdeas are overlaid in Spanish', () => {
  assert.equal(es.about.name, fallback.aboutProfile.name);
  assert.equal(es.about.role, fallback.aboutProfileEs.role);
  assert.equal(es.futureIdeas, fallback.futureIdeasEs);
});

test('shortTitle strips the job noun in both languages', () => {
  assert.equal(en.shortTitle('Backend Software Engineer'), 'Backend');
  assert.equal(en.shortTitle('Data Analyst'), 'Data');
  assert.equal(en.shortTitle('AI Engineer'), 'AI');
  assert.equal(en.shortTitle('Designer'), 'Designer');
  assert.equal(es.shortTitle('Ingeniero de Software Backend'), 'Backend');
  assert.equal(es.shortTitle('Analista de Datos'), 'Datos');
  assert.equal(es.shortTitle('Artista'), 'Artista');
});

// ---- useLocalized (hook, rendered on the server) ---------------------------------------------

function renderHook<T>(read: (value: ReturnType<typeof useLocalized>) => T): T {
  let result!: T;
  const Probe = () => {
    result = read(useLocalized());
    return null;
  };
  renderToString(createElement(Probe));
  return result;
}

test('useLocalized exposes the localizer plus world label helpers', () => {
  const out = renderHook((l) => ({ lang: l.lang, label: l.worldLabel({ id: 'computer', label: 'Computer', hint: 'h' }) }));
  assert.equal(out.lang, 'en');
  assert.ok(out.label.length > 0);
});

test('world labels fall back to the object text for ids without a translation', () => {
  const out = renderHook((l) => ({
    label: l.worldLabel({ id: 'mystery-box', label: 'Mystery', hint: 'Open it' }),
    hint: l.worldHint({ id: 'mystery-box', label: 'Mystery', hint: 'Open it' }),
  }));
  assert.deepEqual(out, { label: 'Mystery', hint: 'Open it' });
});

test('theme wall, centerpiece and hallway door labels are built from the theme', () => {
  const theme = shared.portfolioThemes[0]!;
  const out = renderHook((l) => ({
    wall: l.worldLabel({ id: `${theme.id}-wall`, label: 'x', hint: 'y' }),
    wallHint: l.worldHint({ id: `${theme.id}-wall`, label: 'x', hint: 'y' }),
    center: l.worldHint({ id: `${theme.id}-centerpiece`, label: 'x', hint: 'y' }),
    door: l.worldLabel({ id: `${theme.id}-door-to-main`, label: 'x', hint: 'y' }),
    ghost: l.worldLabel({ id: 'ghost-wall', label: 'Original', hint: 'y' }),
  }));
  assert.ok(out.wall.includes(theme.room), out.wall);
  assert.ok(out.wallHint.includes(theme.title.toLowerCase()), out.wallHint);
  assert.ok(out.center.includes(theme.room), out.center);
  assert.notEqual(out.door, 'x');
  assert.equal(out.ghost, 'Original');
});

test('door and board ids map to their translation keys, not the object text', () => {
  const expected: Record<string, [string, string]> = {
    'door-to-hallway': ['Hallway', 'Choose a room to visit'],
    'door-to-main': ['Hallway', 'Choose where to go next'],
    'vision-board': ['Vision Board', 'Review goals and milestones'],
    'bulletin-board': ['Bulletin Board', 'Read the blog posts'],
    'trophy-shelf': ['Trophy Shelf', 'Browse earned trophies'],
    'dev-terminal': ['Dev Terminal', 'Check the dev activity feed'],
  };
  const out = renderHook((l) =>
    Object.keys(expected).map((id) => [l.worldLabel({ id, label: 'raw', hint: 'raw' }), l.worldHint({ id, label: 'raw', hint: 'raw' })]),
  );
  assert.deepEqual(out, Object.values(expected));
});
