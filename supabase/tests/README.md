# SQL tests for Live together

Runs the migration on a plain PostgreSQL 16 + PostGIS 3 database, with `00_supabase_stub.sql` standing in for
the parts of Supabase it relies on (`auth.users`, `auth.uid()`, the `authenticated` role):

```bash
createdb stroll_test
psql -d stroll_test -v ON_ERROR_STOP=1 -f supabase/tests/00_supabase_stub.sql
psql -d stroll_test -v ON_ERROR_STOP=1 -f supabase/migrations/20261216000000_live_together.sql
psql -d stroll_test -f supabase/tests/live_together_test.sql
```

Each section prints what one user can see. Errors for "direct table access" and "own invite" are expected.
