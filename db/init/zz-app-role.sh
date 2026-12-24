#!/bin/sh
# Runs LAST in docker-entrypoint-initdb.d (zz- prefix), after migrations.
# Creates the least-privilege application role: DML only, no DDL, no
# superuser, cannot update/delete the audit log. The app must connect
# as garage_app (DATABASE_URL), never as POSTGRES_USER.
set -eu
: "${GARAGE_APP_PASSWORD:?Set GARAGE_APP_PASSWORD in .env}"
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_password="$GARAGE_APP_PASSWORD" <<'SQL'
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'garage_app') THEN
    CREATE ROLE garage_app LOGIN;
  END IF;
END $$;
ALTER ROLE garage_app WITH PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE;
REVOKE ALL ON DATABASE :"DBNAME" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"DBNAME" TO garage_app;
GRANT USAGE ON SCHEMA public TO garage_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO garage_app;
REVOKE UPDATE, DELETE ON audit_log FROM garage_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO garage_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO garage_app;
SQL
