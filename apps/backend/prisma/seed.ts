import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { portfolioExperiences, portfolioProjects, portfolioSkills, portfolioTrophies } from '@portfolio/shared';
import { toExperienceRow, toProjectRow, toSkillRow, toTrophyRow } from '../src/lib/content-rows.js';

declare const process: {
  env: Record<string, string | undefined>;
  exit(code?: number): never;
};

const prisma = new PrismaClient();

async function main() {
  console.log(' Starting portfolio seed...');

  await prisma.user.deleteMany();
  await prisma.projectMedia.deleteMany();
  await prisma.dialogueLog.deleteMany();
  await prisma.userVisit.deleteMany();
  await prisma.message.deleteMany();
  await prisma.experience.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.devlogEntry.deleteMany();
  await prisma.post.deleteMany();
  await prisma.project.deleteMany();
  // Goals before trophies — Goal holds the FK to Trophy
  await prisma.goal.deleteMany();
  await prisma.trophy.deleteMany();

  /* -------------------------------------------------------------------------- */
  /*                                    USERS                                   */
  /* -------------------------------------------------------------------------- */

  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@portfolio.com';

  // No fallback password: a default credential here would ship a known admin
  // login to any environment where the seed is run.
  const adminPasswordInput = process.env.ADMIN_PASSWORD;

  if (!adminPasswordInput || adminPasswordInput.length < 12) {
    throw new Error('ADMIN_PASSWORD is required and must be at least 12 characters');
  }

  const adminPassword = await bcrypt.hash(adminPasswordInput, 10);
  await prisma.user.create({
    data: {
      email: adminEmail,
      password: adminPassword,
      name: 'Admin User',
    },
  });

  /* -------------------------------------------------------------------------- */
  /*                                   SKILLS                                   */
  /* -------------------------------------------------------------------------- */

  await prisma.skill.createMany({
    data: portfolioSkills.map(toSkillRow),
  });


  /* -------------------------------------------------------------------------- */
  /*                                 EXPERIENCE                                 */
  /* -------------------------------------------------------------------------- */

  await prisma.experience.createMany({
    data: portfolioExperiences.map(toExperienceRow),
  });


  /* -------------------------------------------------------------------------- */
  /*                                  PROJECTS                                  */
  /* -------------------------------------------------------------------------- */

  await prisma.project.createMany({
    data: portfolioProjects.map((project, index) => toProjectRow(project, index)),
  });


  /* -------------------------------------------------------------------------- */
  /*                                  TROPHIES                                  */
  /* -------------------------------------------------------------------------- */

  const trophyIds = new Map<string, string>();
  for (const trophy of portfolioTrophies) {
    const row = await prisma.trophy.create({ data: toTrophyRow(trophy) });
    trophyIds.set(trophy.id, row.id);
  }
  const deploymentTrophy = { id: trophyIds.get('trophy-first-deploy') ?? null };

  /* -------------------------------------------------------------------------- */
  /*                                    GOALS                                   */
  /* -------------------------------------------------------------------------- */

  await prisma.goal.createMany({
    data: [
      {
        title: 'Contribute to an open-source project',
        description: 'Land a merged PR in a project with 1k+ stars.',
        category: 'Open Source',
        status: 'in_progress',
        targetDate: new Date('2026-12-31'),
        orderIndex: 0,
      },
      {
        title: 'Deploy the portfolio to production',
        description:
          'Ship the interactive 3D portfolio to a live server with CI/CD and monitoring.',
        category: 'Infrastructure',
        status: 'done',
        targetDate: new Date('2026-06-01'),
        orderIndex: 1,
        trophyId: deploymentTrophy.id,
      },
      {
        title: 'Master systems programming with Go',
        description:
          'Build three non-trivial Go projects: an HTTP server, a CLI tool, and a concurrent worker pool.',
        category: 'Technical',
        status: 'in_progress',
        targetDate: new Date('2026-10-01'),
        orderIndex: 2,
      },
      {
        title: 'Speak at a local tech meetup',
        description:
          'Give a talk about building game-like web experiences with React Three Fiber.',
        category: 'Career',
        status: 'planned',
        targetDate: new Date('2027-03-01'),
        orderIndex: 3,
      },
    ],
  });

  /* -------------------------------------------------------------------------- */
  /*                                    POSTS                                   */
  /* -------------------------------------------------------------------------- */

  await prisma.post.createMany({
    data: [
      {
        title: 'Why I Built My Portfolio as a Game',
        slug: 'why-i-built-my-portfolio-as-a-game',
        body: [
          '# Why I Built My Portfolio as a Game',
          '',
          'Most portfolios are a scrollable list of cards. I wanted mine to feel like a place you *visit*.',
          '',
          '## The idea',
          '',
          'A small 3D room rendered with **React Three Fiber**, where each prop is an interactable that opens an overlay: projects on the desk, skills on the bookshelf, contact on the mailbox.',
          '',
          '## What I learned',
          '',
          '- Keeping draw calls low matters more than fancy materials.',
          '- Lazy-loading the 3D scene keeps the initial bundle sane.',
          '- A typed API client shared with the backend via Zod schemas removes a whole class of bugs.',
        ].join('\n'),
        publishedAt: new Date('2026-05-20'),
      },
      {
        title: 'Shipping to Production on a Tiny Server',
        slug: 'shipping-to-production-on-a-tiny-server',
        body: [
          '# Shipping to Production on a Tiny Server',
          '',
          'The portfolio runs on a small VM with strict memory limits, so every container counts.',
          '',
          '## The stack',
          '',
          '- Express + Prisma + PostgreSQL on the backend',
          '- Vite-built React frontend served by nginx',
          '- Docker Compose with memory caps per service',
          '',
          '## Lessons',
          '',
          'CORS origins, email delivery, and room boundaries all behave differently in production. Test the deployed build, not just `npm run dev`.',
        ].join('\n'),
        publishedAt: new Date('2026-06-02'),
      },
      {
        title: 'Devlog: Goals, Trophies, and a Blog Room',
        slug: 'devlog-goals-trophies-blog-room',
        body: [
          '# Devlog: Goals, Trophies, and a Blog Room',
          '',
          'This update adds three new content types to the portfolio:',
          '',
          '1. **Goals** — what I am working toward, kanban-style.',
          '2. **Trophies** — milestones already earned, displayed on a shelf.',
          '3. **Posts** — this very devlog, plus an auto-generated activity feed fed by GitHub webhooks.',
          '',
          'The activity feed uses a phrase bank instead of an LLM: cheap, fast, and deterministic to test.',
        ].join('\n'),
        publishedAt: new Date('2026-06-09'),
      },
    ],
  });

  console.log(' Portfolio seed completed successfully');
}
main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
