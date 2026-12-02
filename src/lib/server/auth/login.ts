import { eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { users } from '../db/schema.ts';
import { hashPassword, verifyDummyPassword, verifyPassword } from './password.ts';
import type { SessionUser } from './session.ts';
import { normalizeUsername, validatePassword, validateUsername } from './validation.ts';

/** Checks a username / password pair. Returns the user, or null if they don't match. */
export async function authenticate(
	db: Db,
	username: string,
	password: string
): Promise<SessionUser | null> {
	const user = db
		.select()
		.from(users)
		.where(eq(users.username, normalizeUsername(username)))
		.get();

	if (!user) return verifyDummyPassword(password).then(() => null);

	const valid = await verifyPassword(user.passwordHash, password);
	return valid ? { id: user.id, username: user.username, displayName: user.displayName } : null;
}

export class UserCreationError extends Error {}

/** Creates an account (used by the `user:create` script: there is no public sign-up). */
export async function createUser(
	db: Db,
	input: { username: string; displayName: string; password: string }
): Promise<SessionUser> {
	const username = normalizeUsername(input.username);
	const displayName = input.displayName.trim();

	const error =
		validateUsername(username) ??
		validatePassword(input.password) ??
		(displayName ? null : 'Le nom affiché ne peut pas être vide.');
	if (error) throw new UserCreationError(error);

	if (db.select({ id: users.id }).from(users).where(eq(users.username, username)).get()) {
		throw new UserCreationError(`L'identifiant « ${username} » est déjà pris.`);
	}

	const passwordHash = await hashPassword(input.password);
	return db
		.insert(users)
		.values({ username, displayName, passwordHash })
		.returning({ id: users.id, username: users.username, displayName: users.displayName })
		.get();
}
