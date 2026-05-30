import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// __dirname is apps/api/src/db (or apps/api/dist/db in production)
// .env.local is host-only (localhost); do not override Compose DATABASE_URL in Docker.
const databaseUrlFromRuntime = !!process.env.DATABASE_URL;
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config({
  path: path.resolve(__dirname, '../../.env.local'),
  override: !databaseUrlFromRuntime,
});

import bcrypt from 'bcryptjs';
import { prisma } from './client.js';
import { provisionDemoDashboard } from './provision-demo.js';

async function seed() {
  console.log('Seeding database...');

  const password = await bcrypt.hash('password123', 12);

  const user = await prisma.user.upsert({
    where: { email: 'demo@digitwin.dev' },
    update: {},
    create: {
      email: 'demo@digitwin.dev',
      password,
      name: 'Demo User',
    },
  });

  const dashboard = await provisionDemoDashboard(user.id, {
    dashboardId: 'demo-dashboard',
    modelId: 'demo-model',
  });

  console.log(`Created demo user: ${user.email}`);
  console.log(`Created demo dashboard: ${dashboard.name} (model + ${4} tags)`);
  console.log('\nDemo credentials:');
  console.log('  Email: demo@digitwin.dev');
  console.log('  Password: password123');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
