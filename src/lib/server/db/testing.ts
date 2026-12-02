import { createDb, runMigrations, type Db } from './client.ts';

/** Fresh in-memory database with all migrations applied (for tests). */
export function createTestDb(): Db {
	const db = createDb(':memory:');
	runMigrations(db);
	return db;
}
