#!/usr/bin/env node
// Every rpc('name') the page calls must have a `create function name` in supabase/migrations.
// Catches a page change that needs SQL nobody has written down.
import { readFileSync, readdirSync } from 'node:fs';

// Known gaps: the live database has these, but no committed SQL creates them.
// See supabase/migrations/README.md. Remove an entry once a migration creates it.
const ALLOW = new Map([
  ['set_level', 'live only; body unknown (supabase/migrations/README.md "Known gaps")'],
]);

const html = readFileSync('index.html', 'utf8');
const called = [...new Set([...html.matchAll(/\brpc\(\s*['"]([a-z_][a-z0-9_]*)['"]/gi)].map(m => m[1]))].sort();
const sql = readdirSync('supabase/migrations').filter(f => f.endsWith('.sql'))
  .map(f => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n');
const created = new Set([...sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?"?([a-z_][a-z0-9_]*)"?\s*\(/gi)].map(m => m[1].toLowerCase()));

let bad = 0;
for (const name of called) {
  if (created.has(name)) continue;
  if (ALLOW.has(name)) { console.log(`allow ${name}: ${ALLOW.get(name)}`); continue; }
  bad++; console.log(`FAIL  rpc('${name}') is called in index.html but no migration creates it`);
}
for (const name of ALLOW.keys()) if (created.has(name)) console.log(`note  ${name} is now created by a migration; remove it from ALLOW in scripts/check-rpcs.mjs`);
console.log(`${called.length} RPCs called, ${bad} missing`);
process.exit(bad ? 1 : 0);
