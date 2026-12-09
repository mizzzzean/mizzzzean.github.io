-- NOT reconstructed from any commit. Known gap: the live database has listings.pinned
-- (index.html orders by pinned.desc; 202612081433_pass_gender.sql selects l.pinned and
-- 202612081546_* runs "where not pinned"), but no committed SQL creates the column.
-- Type and default are inferred (boolean, false); the live column may differ.
-- Exists so the history can be replayed on a test database. Additive and idempotent;
-- the live database already has this column, so there is nothing to run there.
alter table listings add column if not exists pinned boolean not null default false;
