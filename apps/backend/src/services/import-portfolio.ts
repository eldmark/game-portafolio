import { Prisma } from '@prisma/client';
import { portfolioImportSchema, type PortfolioImportResult } from '@portfolio/shared';
import { badRequest } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';

function trophyKey(title: string, date: Date) {
  return JSON.stringify([title.trim().toLowerCase(), date.toISOString().slice(0, 10)]);
}

export async function importPortfolio(raw: unknown): Promise<PortfolioImportResult> {
  const parsed = portfolioImportSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    const field = issue.path.join('.');
    throw badRequest(field ? `${field}: ${issue.message}` : issue.message);
  }
  const { projects, trophies } = parsed.data;

  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const storedProjects = await tx.project.findMany({
          where: { slug: { in: projects.map(({ slug }) => slug) } },
          select: { slug: true },
        });
        const storedTrophies = await tx.trophy.findMany({
          select: { title: true, dateEarned: true },
        });
        const slugs = new Set(storedProjects.map(({ slug }) => slug));
        const trophyKeys = new Set(storedTrophies.map(({ title, dateEarned }) => trophyKey(title, dateEarned)));
        let projectsAdded = 0;
        let trophiesAdded = 0;

        for (const { media, ...project } of projects) {
          if (slugs.has(project.slug)) continue;
          await tx.project.create({
            data: {
              ...project,
              media: { create: media.map(({ type, url, alt, orderIndex }) => ({ type, url, alt, orderIndex })) },
            },
          });
          slugs.add(project.slug);
          projectsAdded++;
        }

        for (const trophy of trophies) {
          const dateEarned = new Date(trophy.dateEarned);
          const key = trophyKey(trophy.title, dateEarned);
          if (trophyKeys.has(key)) continue;
          await tx.trophy.create({ data: { ...trophy, dateEarned } });
          trophyKeys.add(key);
          trophiesAdded++;
        }

        return {
          projects: { added: projectsAdded, skipped: projects.length - projectsAdded },
          trophies: { added: trophiesAdded, skipped: trophies.length - trophiesAdded },
        };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (attempt === 3 || !(error instanceof Prisma.PrismaClientKnownRequestError) ||
          !['P2002', 'P2034'].includes(error.code)) {
        throw error;
      }
    }
  }
}
