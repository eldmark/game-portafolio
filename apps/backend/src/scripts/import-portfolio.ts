import { readFile } from 'node:fs/promises';
import { prisma } from '../lib/prisma.js';
import { importPortfolio } from '../services/import-portfolio.js';

try {
  const file = process.argv[2];
  if (!file) throw new Error('Provide the path to a portfolio JSON file');
  const content = JSON.parse(await readFile(file, 'utf8')) as unknown;
  console.log(JSON.stringify(await importPortfolio(content)));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
