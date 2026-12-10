import { portfolioSkills } from '@portfolio/shared';

/** Skill book size in metres: W cover width, H height, T thickness, C board thickness. */
export const BOOK = { W: 0.3, H: 0.37, T: 0.13, C: 0.012 };

/**
 * How large an open book is held in front of the camera, as a share of the screen. The 3D book
 * and the HTML pages laid over it both use this, so the pages land exactly on the book.
 */
export const READING_FIT = { height: 0.68, width: 0.92, aspect: (2 * BOOK.W) / BOOK.H };

/** Cloth colors for the skill books, in shelf order. */
const bindings = ['#B8652E', '#33589A', '#3F6E6D', '#9A4F68', '#4E5E82', '#6A4E8C', '#7A5A3A', '#2F5E5A'];

export type SkillBook = {
  id: string;
  title: string;
  reasoning: string;
  level: number;
  techs: string[];
  color: string;
};

/** One book per CV skill line; opening it shows that line's technologies. */
export const skillBooks: SkillBook[] = portfolioSkills.map((skill, index) => ({
  id: skill.id,
  title: skill.name,
  reasoning: skill.reasoning,
  level: skill.level,
  techs: skill.appliedIn,
  color: bindings[index % bindings.length]!,
}));
