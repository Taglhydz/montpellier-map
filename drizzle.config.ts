import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { defineConfig } from 'drizzle-kit';

// drizzle-kit does not read .env by itself (SvelteKit does, but only for the app).
if (existsSync('.env')) process.loadEnvFile('.env');

const databasePath = process.env.DATABASE_PATH || 'data/montpellier-map.db';
// SQLite creates the file, but not its folder.
mkdirSync(dirname(databasePath), { recursive: true });

export default defineConfig({
	dialect: 'sqlite',
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	dbCredentials: { url: databasePath },
	strict: true,
	verbose: true
});
