@AGENTS.md

## Database migrations

`supabase/migrations/` is the only record of the database schema; there's no separate schema file. `20261203120000_baseline.sql` builds the whole schema on a fresh project, and every change after it is a new migration file.

- **To change the schema**, add `supabase/migrations/<yyyyMMddHHmmss>_<what_it_does>.sql`, timestamped after the latest one. Never edit a migration that's already been applied: the live project won't run it again, so the edit would never reach it.
- **Read the live database** with `supabase db query --linked "<sql>"` before writing a migration, so it's written against what's really there. Queries that only read are fine to run, but nothing blocks writes through this command, so keep to SELECT; anything else falls under the ask-first rule below.
- **Before pushing**, check for data the migration would trip over (for example, duplicates before a unique index), and make the migration stop with a clear error if it finds any.
- **Ask the user before anything that writes to the live project**: `supabase db push`, `supabase migration repair`, or a query that changes data. Run `supabase db push --linked --dry-run` first to show what would run.
- **Docker isn't installed**, so `supabase db dump`, `db diff`, `db reset` and a local database don't work. To test a migration, run it in PGlite (`@electric-sql/pglite`, installed in a scratch folder rather than the project), with stand-ins for Supabase's `auth` and `storage` schemas and its `anon`, `authenticated` and `service_role` roles.

## Before committing

Run the `code-reviewer` agent on the uncommitted changes before every commit. Fix what it finds, or tell the user why a finding doesn't apply, then commit.
