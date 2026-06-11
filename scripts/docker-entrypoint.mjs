#!/usr/bin/env node
/**
 * X Frameza container entrypoint.
 *
 *  1. Wait for PostgreSQL to accept connections.
 *  2. Apply the schema (prisma migrate deploy, falling back to db push).
 *  3. Seed the database if it's empty (idempotent for restarts).
 *  4. Launch the Next.js standalone server.
 *
 * Designed so `docker-compose up` works with zero manual steps.
 */
import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';

const log = (msg) => console.log(`\x1b[36m[entrypoint]\x1b[0m ${msg}`);
const err = (msg) => console.error(`\x1b[31m[entrypoint]\x1b[0m ${msg}`);

function parseDbUrl(url) {
  try {
    const u = new URL(url);
    return { host: u.hostname, port: Number(u.port || 5432) };
  } catch {
    return { host: 'db', port: 5432 };
  }
}

function waitForPort(host, port, timeoutMs = 60000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.createConnection({ host, port });
      socket.once('connect', () => { socket.end(); resolve(); });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - start > timeoutMs) return reject(new Error(`Timed out waiting for ${host}:${port}`));
        setTimeout(attempt, 1500);
      });
    };
    attempt();
  });
}

function run(cmd, args) {
  log(`$ ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, { stdio: 'inherit', env: process.env });
  return res.status === 0;
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) { err('DATABASE_URL is not set'); process.exit(1); }

  const { host, port } = parseDbUrl(dbUrl);
  log(`Waiting for database at ${host}:${port}…`);
  await waitForPort(host, port);
  log('Database is up.');

  // Apply schema. Prefer migrations; fall back to push for first-run/no-migrations.
  const migrated = run('npx', ['prisma', 'migrate', 'deploy']);
  if (!migrated) {
    log('No migrations applied (or none exist) — running prisma db push.');
    if (!run('npx', ['prisma', 'db', 'push', '--skip-generate', '--accept-data-loss'])) {
      err('Failed to apply schema.');
      process.exit(1);
    }
  }

  // Seed only when empty (avoid clobbering data on restart).
  if (process.env.SEED_ON_START !== 'false') {
    log('Checking whether to seed…');
    const check = spawnSync(
      'node',
      ['-e', `const{PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.user.count().then(c=>{console.log(c);process.exit(0)}).catch(()=>{console.log(-1);process.exit(0)})`],
      { encoding: 'utf8', env: process.env },
    );
    const count = parseInt((check.stdout || '').trim(), 10);
    if (count === 0) {
      log('Database empty — seeding demo data.');
      run('npx', ['tsx', 'prisma/seed.ts']);
    } else {
      log(`Database already has ${count} users — skipping seed.`);
    }
  }

  log('Starting Next.js server…');
  const server = spawn('node', ['server.js'], { stdio: 'inherit', env: process.env });
  server.on('exit', (code) => process.exit(code ?? 0));
}

main().catch((e) => { err(e.message); process.exit(1); });
