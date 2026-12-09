# mizzzzean.github.io — `claude/schema-transfer`

This branch holds the database SQL for BeforeItMelts (https://beforeitmelts.fyi). The SQL is run by hand in the Supabase SQL Editor.

## Files

| File | What it is |
|---|---|
| `schema.sql` | The first full database schema (tables, row-level security, database functions), added in 95f1ef5. Later changes are in `mig.sql`, not here. |
| `mig.sql` | The most recent migration. Each new migration replaces this file's contents. |
| `index.html` | An early version of the site page, from when this branch was created. |
| `CNAME` | Custom-domain file (`beforeitmelts.fyi`). |

## History

Every earlier version of `mig.sql` is in this branch's git history, one commit per migration:

```sh
git log -p -- mig.sql schema.sql
```
