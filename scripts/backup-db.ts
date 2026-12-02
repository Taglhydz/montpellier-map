/**
 * Consistent copy of the SQLite database, made while the app keeps running:
 * `node scripts/backup-db.ts <file>` (inside the container: see deploy/backup.sh).
 *
 * Copying the .db file by hand while the app writes to it can give a corrupt copy;
 * SQLite's backup API cannot.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';

if (existsSync('.env')) process.loadEnvFile('.env');
const source = process.env.DATABASE_PATH || 'data/montpellier-map.db';
const target = process.argv[2];

if (!target) {
	console.error('Usage : node scripts/backup-db.ts <fichier-de-sauvegarde.db>');
	process.exit(1);
}
if (!existsSync(source)) {
	console.error(`Base introuvable : ${source}`);
	process.exit(1);
}

mkdirSync(dirname(target), { recursive: true });
const db = new Database(source, { readonly: true, fileMustExist: true });
try {
	await db.backup(target);
	console.log(`Sauvegarde de ${source} → ${target}`);
} finally {
	db.close();
}
