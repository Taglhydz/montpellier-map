/**
 * Run before the end-to-end tests start the server: a brand new database with one account.
 * Started by playwright.config.ts (webServer), with the same DATABASE_PATH and UPLOAD_DIR.
 */
import { rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { createUser } from '../src/lib/server/auth/login.ts';
import { createDb, runMigrations } from '../src/lib/server/db/client.ts';

const databasePath = process.env.DATABASE_PATH;
if (!databasePath?.includes('e2e')) {
	// Safety: never wipe a real database by mistake.
	throw new Error(`DATABASE_PATH doit pointer vers une base de test (reçu : ${databasePath})`);
}

rmSync(dirname(databasePath), { recursive: true, force: true });
const db = createDb(databasePath);
runMigrations(db);
await createUser(db, { username: 'tom', displayName: 'Tom', password: 'mot-de-passe-de-test' });
console.log(`Base de test prête : ${databasePath}`);
