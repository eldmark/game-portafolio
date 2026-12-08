import { portfolioProjects, portfolioSkills } from '@portfolio/shared';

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

/** Cloth colors for the skill books, in shelf order. */
const bindings = ['#B8652E', '#33589A', '#3F6E6D', '#9A4F68', '#4E5E82', '#6A4E8C', '#7A5A3A', '#2F5E5A'];

export type SkillBook = {
  id: string;
  title: string;
  reasoning: string;
  level: number;
  techs: string[];
  color: string;
  /** distinct projects that use any technology in this book */
  projectCount: number;
};

/** One book per CV skill line; opening it shows that line's technologies. */
export const skillBooks: SkillBook[] = portfolioSkills.map((skill, index) => ({
  id: skill.id,
  title: skill.name,
  reasoning: skill.reasoning,
  level: skill.level,
  techs: skill.appliedIn,
  color: bindings[index % bindings.length]!,
  projectCount: new Set(skill.appliedIn.flatMap((tech) => projectsUsing(tech))).size,
}));
