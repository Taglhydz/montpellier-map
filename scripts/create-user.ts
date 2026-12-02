/**
 * Creates an account: `npm run user:create`.
 * There is no public sign-up page: the two accounts of the app are created with this script.
 */
import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { createUser, UserCreationError } from '../src/lib/server/auth/login.ts';
import { createDb, runMigrations } from '../src/lib/server/db/client.ts';

if (existsSync('.env')) process.loadEnvFile('.env');
const databasePath = process.env.DATABASE_PATH || 'data/montpellier-map.db';

/** Output that can be muted, to hide the password while it is typed. */
let muted = false;
const output = new Writable({
	write(chunk: Buffer, _encoding, callback) {
		if (!muted) process.stdout.write(chunk);
		callback();
	}
});
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });

// Lines are queued as they arrive, so that answers piped in all at once are not lost.
const lines: string[] = [];
const waiting: ((line: string | undefined) => void)[] = [];
let closed = false;
rl.on('line', (line) => (waiting.length ? waiting.shift()!(line) : lines.push(line)));
rl.on('close', () => {
	closed = true;
	for (const resolve of waiting.splice(0)) resolve(undefined);
});

async function ask(question: string, { hidden = false } = {}): Promise<string> {
	process.stdout.write(question);
	muted = hidden;
	const line =
		lines.shift() ??
		(closed ? undefined : await new Promise<string | undefined>((r) => waiting.push(r)));
	muted = false;
	if (hidden || !process.stdin.isTTY) process.stdout.write('\n');
	if (line === undefined) throw new UserCreationError('Saisie interrompue.');
	return line;
}

try {
	console.log(`Création d'un compte dans ${databasePath}\n`);
	const username = await ask('Identifiant : ');
	const displayName = await ask('Nom affiché : ');
	const password = await ask('Mot de passe : ', { hidden: true });
	const confirmation = await ask('Confirmation : ', { hidden: true });

	if (password !== confirmation) {
		throw new UserCreationError('Les mots de passe ne correspondent pas.');
	}

	const db = createDb(databasePath);
	runMigrations(db);
	const user = await createUser(db, { username, displayName, password });
	console.log(`\n✔ Compte « ${user.username} » créé (${user.displayName}).`);
} catch (error) {
	if (!(error instanceof UserCreationError)) throw error;
	console.error(`\n✖ ${error.message}`);
	process.exitCode = 1;
} finally {
	rl.close();
}
