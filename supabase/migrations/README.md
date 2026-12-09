# supabase/migrations

The database SQL for BeforeItMelts, in run order (file names start with `YYYYMMDDHHMM`, UTC).

## What is here

| Files | Where they come from | Run on the live database? |
|---|---|---|
| `202612081242_initial_schema.sql` | `schema.sql` from `claude/schema-transfer` 95f1ef5 | **No**, already run |
| `202612081433_…` to `202612090403_…` | each version of `mig.sql` from `claude/schema-transfer`, one file per commit, named by commit time | **No**, already run |
| `202612081300_known_gap_listings_pinned.sql` | not from any commit; fills a gap so the history replays on a test database | **No**, the live database already has the column |
| later files | new migrations | Yes, if she wants that piece (see "Step-by-step for Claude" in the main README) |

Every reconstructed file starts with `-- reconstructed from claude/schema-transfer <sha> …; live database may differ`. The commit times are when the SQL was saved to git, not when it was run in Supabase.

## Known gaps (live database has them, no committed SQL creates them)

- **`listings.pinned`**: the page orders by it and later migrations read it. A stand-in (`boolean not null default false`, inferred) is in `202612081300_known_gap_listings_pinned.sql`.
- **`set_level(v)`** and **`profiles.level`**: the page calls `rpc('set_level')` and shows `profile.level`, but no committed SQL creates them, so `my_profile()` in these files also does not return `level`. Not reconstructed: the real function body is unknown. On a test database built from these files, setting your level fails.
- Anything changed directly in the Supabase dashboard or SQL editor without being saved to `mig.sql` is missing too. Only a schema dump of the live database (`supabase db dump --schema-only`) would show the full picture.

## Adding a migration

New file `supabase/migrations/<YYYYMMDDHHMM>_<name>.sql`: additive and safe to re-run (`if not exists`, `create or replace`); every new or changed function ends with explicit `revoke execute … from public, anon` and `grant execute … to authenticated` (only what the page needs); last line `notify pgrst, 'reload schema';`. In the same commit, add a line to "What's different from main" and a step to "Step-by-step for Claude" in the main README. Never edit an old file; fix forward with a new one.

## Testing locally

```sh
npm install
node scripts/test-migrations.mjs
```

This replays every file on an in-memory Postgres (PGlite) with Supabase stand-ins (`scripts/supabase-stubs.sql`: roles `anon` / `authenticated` / `service_role`, `auth.users`, `auth.uid()`), then runs `supabase/tests/*.sql`. See `supabase/tests/000_harness_smoke.sql` for the helpers (`tests.new_user`, `tests.as_user`, `tests.as_anon`, `tests.ok`, `tests.throws`). Results mean "tested on local Postgres with Supabase stubs", not on her database.
