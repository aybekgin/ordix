-- This script creates a separate database for Keycloak
-- It runs automatically when the PostgreSQL container starts for the first time

-- Check if the database already exists
SELECT 'CREATE DATABASE keycloak_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'keycloak_db')\gexec

-- Grant privileges to the ordix_user
GRANT ALL PRIVILEGES ON DATABASE keycloak_db TO ordix_user;

-- Connect to keycloak_db and create schema (optional, Keycloak will create schema automatically)
\c keycloak_db

-- You can add additional configuration here if needed
-- For example, create extensions or set permissions

-- Note: Keycloak will automatically create all necessary tables and schemas
-- when it starts for the first time
