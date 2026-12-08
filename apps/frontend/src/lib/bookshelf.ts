import { portfolioProjects, portfolioSkills } from '@portfolio/shared';
import { getTechIcon } from './tech-icons';

/** Books per skill group on the shelf. */
const BOOKS_PER_GROUP = 6;

export type ShelfBook = { name: string; group: string; color: string; ink: string; usedIn: string[] };

function inkFor(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#2A2520' : '#FBF8F3';
}

const neutralSpines = ['#554C41', '#6B5A48', '#3F4A5E', '#4E5E5A'];

/** 'C++17' and 'C++', 'Vue 3' and 'Vue', 'Prisma ORM' and 'Prisma' are the same thing here. */
function normalize(tech: string) {
  return tech
    .toLowerCase()
    .replace(/\s*\(.*\)$/, '')
    .replace(/\s+orm$/, '')
    .replace(/\s*\d+$/, '')
    .trim();
}

/** Projects whose stack lists this technology, by title before the em dash. */
export function projectsUsing(tech: string) {
  const key = normalize(tech);
  return portfolioProjects
    .filter((project) => project.stack.some((item) => normalize(item) === key))
    .map((project) => project.title.split(' — ')[0]!);
}

/** One book per technology, grouped like the CV's skill lines. */
const shelved = new Set<string>();

export const shelfBooks: ShelfBook[] = portfolioSkills.flatMap((skill, groupIndex) => {
  // the technologies I used most make the shelf; brand marks break ties, then CV order
  const ranked = skill.appliedIn
    .filter((tech) => !shelved.has(tech))
    .map((tech, order) => ({ tech, order, uses: projectsUsing(tech).length, mark: getTechIcon(tech) ? 1 : 0 }))
    .sort((a, b) => b.uses - a.uses || b.mark - a.mark || a.order - b.order)
    .slice(0, BOOKS_PER_GROUP)
    .sort((a, b) => a.order - b.order)
    .map((item) => item.tech);
  ranked.forEach((tech) => shelved.add(tech));
  return ranked.map((name, index) => {
    const icon = getTechIcon(name);
    // very dark brand colors read as black spines; lift them to the room's umber
    const brand = icon ? `#${icon.hex}` : neutralSpines[(groupIndex + index) % neutralSpines.length]!;
    const color = brand === '#000000' || brand === '#191919' || brand === '#2D3748' ? '#2E2A33' : brand;
    return { name, group: skill.name, color, ink: inkFor(color), usedIn: projectsUsing(name) };
  });
});

export const shelfBookNames = new Set(shelfBooks.map((book) => book.name));
