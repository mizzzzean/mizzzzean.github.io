#!/usr/bin/env node
// Local database test, no Docker and no Supabase account:
//   1. start Postgres in memory (PGlite),
//   2. add Supabase stand-ins (scripts/supabase-stubs.sql: roles, auth.users, auth.uid(), test helpers),
//   3. apply every supabase/migrations/*.sql in name order,
//   4. run every supabase/tests/*.sql (each inside a transaction that is rolled back).
// Results mean "tested on local Postgres with Supabase stubs", not on her database.
//
// Usage: npm install && node scripts/test-migrations.mjs [--only <substring>]
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const migDir = join(root, 'supabase', 'migrations');
const testDir = join(root, 'supabase', 'tests');
const only = (() => { const i = process.argv.indexOf('--only'); return i > 0 ? process.argv[i + 1] : null; })();
const sqlFiles = dir => existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.sql')).sort() : [];

const db = new PGlite();
let failed = 0;

function where(err, sql) {
  // Turn Postgres's character position into a line number of the file.
  const pos = Number(err.position);
  if (!pos || !sql) return '';
  return ` (line ${sql.slice(0, pos).split('\n').length})`;
}

async function step(label, fn) {
  try { await fn(); console.log(`ok    ${label}`); return true; }
  catch (e) { failed++; console.log(`FAIL  ${label}\n      ${e.message}${e._where || ''}`); return false; }
}

await step('supabase stubs', () => db.exec(readFileSync(join(root, 'scripts', 'supabase-stubs.sql'), 'utf8')));

// Migrations: stop at the first failure, because later files build on earlier ones.
for (const f of sqlFiles(migDir)) {
  const sql = readFileSync(join(migDir, f), 'utf8');
  const good = await step(`migration ${f}`, async () => {
    try { await db.exec(sql); } catch (e) { e._where = where(e, sql); throw e; }
  });
  if (!good) { console.log('\nStopped: later migrations depend on this one.'); process.exit(1); }
}

// Tests: each file runs as the superuser in its own transaction, rolled back afterwards.
const tests = sqlFiles(testDir).filter(f => !only || f.includes(only));
for (const f of tests) {
  const sql = readFileSync(join(testDir, f), 'utf8');
  await step(`test ${f}`, async () => {
    await db.exec('begin');
    try { await db.exec(sql); } catch (e) { e._where = where(e, sql); throw e; }
    finally { await db.exec('rollback'); }
  });
}

console.log(`\n${sqlFiles(migDir).length} migrations applied, ${tests.length} test files, ${failed} failed`);
console.log('(tested on local Postgres with Supabase stubs, not on her database)');
process.exit(failed ? 1 : 0);
