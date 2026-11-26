# Database artifacts

- `migrations/001_initial_schema.sql`: initial MySQL schema.
- `seeds/001_reference_data.sql`: roles, permissions and editable lookup options.

## Notes

1. Target MySQL 8.0+ with InnoDB and `utf8mb4`.
2. The application must execute migrations through a migration runner and record each successful migration in a `schema_migrations` table (Codex should create this table in the runner before applying migrations).
3. The SQL creates the `mdh_booking` database for local convenience. For managed production hosting, provision the database separately and remove/skip `CREATE DATABASE` / `USE` if the database user has no create-database privilege.
4. Do not seed a default admin password. Create the first admin through the secure CLI command.
5. Add future schema changes as new numbered migrations; do not rewrite an applied migration in a deployed environment.
6. All financial amounts use `DECIMAL(12,2)`.
