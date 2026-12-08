import type { Experience, Skill, TrophyContent, portfolioProjects } from '@portfolio/shared';

type ProjectContent = (typeof portfolioProjects)[number];

// Shapes shared content into Prisma create/update rows. The content ids are only
// stable keys for the frontend fallback; the database keeps its own cuid ids.
// The API lists projects by featured, then newest createdAt first. Stepping createdAt
// down by content position makes that order match content.ts on every seed or sync.
const ORDER_BASE = Date.parse('2026-12-01T00:00:00.000Z');

export function toProjectRow(
  { id: _id, year: _year, highlight: _highlight, themes: _themes, demoUrl: _demoUrl, gallery: _gallery, ...project }: ProjectContent,
  index = 0,
) {
  return {
    ...project,
    createdAt: new Date(ORDER_BASE - index * 60_000),
    githubUrl: project.githubUrl ?? null,
    liveUrl: project.liveUrl ?? null,
    thumbnail: project.thumbnail ?? null,
    gifDemo: project.gifDemo ?? null,
  };
}

export function toExperienceRow({ id: _id, ...experience }: Experience) {
  return {
    ...experience,
    startDate: new Date(experience.startDate),
    endDate: experience.endDate ? new Date(experience.endDate) : null,
  };
}

export function toSkillRow({ id: _id, ...skill }: Skill) {
  return { ...skill, icon: skill.icon ?? null };
}

export function toTrophyRow({ id: _id, projects: _projects, ...trophy }: TrophyContent) {
  return {
    ...trophy,
    icon: trophy.icon ?? null,
    proofUrl: trophy.proofUrl ?? null,
    dateEarned: new Date(trophy.dateEarned),
  };
}
