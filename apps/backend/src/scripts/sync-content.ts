// Non-destructive content update for a live database: upserts projects by slug,
// experiences by company + role, skills by name and trophies by title, from the shared content
// module. Unlike the seed, it never touches users, messages, visits, posts or goals, and --prune
// never removes trophies (some are earned through goals in the admin).
//
//   npm run db:sync-content --workspace @portfolio/backend            # upsert only
//   npm run db:sync-content --workspace @portfolio/backend -- --prune # also remove
//                                                                      # rows not in content
import { portfolioExperiences, portfolioProjects, portfolioSkills, portfolioTrophies } from '@portfolio/shared';
import { prisma } from '../lib/prisma.js';
import { toExperienceRow, toProjectRow, toSkillRow, toTrophyRow } from '../lib/content-rows.js';

async function main() {
  const prune = process.argv.includes('--prune');

  for (const [index, project] of portfolioProjects.entries()) {
    const row = toProjectRow(project, index);
    await prisma.project.upsert({ where: { slug: row.slug }, create: row, update: row });
  }
  console.log(`projects: upserted ${portfolioProjects.length}`);

  for (const experience of portfolioExperiences) {
    const row = toExperienceRow(experience);
    const existing = await prisma.experience.findFirst({
      where: { company: row.company, role: row.role },
      select: { id: true },
    });
    if (existing) await prisma.experience.update({ where: { id: existing.id }, data: row });
    else await prisma.experience.create({ data: row });
  }
  console.log(`experiences: upserted ${portfolioExperiences.length}`);

  for (const skill of portfolioSkills) {
    const row = toSkillRow(skill);
    const existing = await prisma.skill.findFirst({ where: { name: row.name }, select: { id: true } });
    if (existing) await prisma.skill.update({ where: { id: existing.id }, data: row });
    else await prisma.skill.create({ data: row });
  }
  console.log(`skills: upserted ${portfolioSkills.length}`);

  for (const trophy of portfolioTrophies) {
    const row = toTrophyRow(trophy);
    const existing = await prisma.trophy.findFirst({ where: { title: row.title }, select: { id: true } });
    if (existing) await prisma.trophy.update({ where: { id: existing.id }, data: row });
    else await prisma.trophy.create({ data: row });
  }
  console.log(`trophies: upserted ${portfolioTrophies.length}`);

  if (prune) {
    const slugs = portfolioProjects.map((project) => project.slug);
    const removedProjects = await prisma.project.deleteMany({ where: { slug: { notIn: slugs } } });
    const keep = portfolioExperiences.map(({ company, role }) => ({ company, role }));
    const removedExperiences = await prisma.experience.deleteMany({ where: { NOT: { OR: keep } } });
    const removedSkills = await prisma.skill.deleteMany({
      where: { name: { notIn: portfolioSkills.map((skill) => skill.name) } },
    });
    console.log(
      `pruned: ${removedProjects.count} projects, ${removedExperiences.count} experiences, ${removedSkills.count} skills`,
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
