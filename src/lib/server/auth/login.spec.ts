import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '../db/client.ts';
import { users } from '../db/schema.ts';
import { createTestDb } from '../db/testing.ts';
import { authenticate, createUser, UserCreationError } from './login.ts';

const PASSWORD = 'un mot de passe solide';
let db: Db;

beforeEach(() => {
	db = createTestDb();
});

describe('createUser', () => {
	it('stores the user with a hashed password and a lowercase username', async () => {
		const user = await createUser(db, {
			username: ' Tom ',
			displayName: ' Tom ',
			password: PASSWORD
		});

		expect(user).toMatchObject({ username: 'tom', displayName: 'Tom' });
		expect(user.id).toBeTypeOf('number');
		const [stored] = db.select().from(users).all();
		expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
	});

	it('refuses a username that is already taken, whatever its case', async () => {
		await createUser(db, { username: 'tom', displayName: 'Tom', password: PASSWORD });

		await expect(
			createUser(db, { username: 'TOM', displayName: 'Autre', password: PASSWORD })
		).rejects.toThrow(/déjà pris/);
	});

	it.each([
		{ username: 'x', displayName: 'Tom', password: PASSWORD },
		{ username: 'tom', displayName: '  ', password: PASSWORD },
		{ username: 'tom', displayName: 'Tom', password: 'court' }
	])('refuses invalid input %o', async (input) => {
		await expect(createUser(db, input)).rejects.toBeInstanceOf(UserCreationError);
	});
});

describe('authenticate', () => {
	beforeEach(async () => {
		await createUser(db, { username: 'tom', displayName: 'Tom', password: PASSWORD });
	});

	it('returns the user for the right password, username case ignored', async () => {
		expect(await authenticate(db, 'Tom', PASSWORD)).toMatchObject({ username: 'tom' });
	});

	it('returns null for a wrong password', async () => {
		expect(await authenticate(db, 'tom', 'mauvais mot de passe')).toBeNull();
	});

	it('returns null for an unknown user', async () => {
		expect(await authenticate(db, 'inconnu', PASSWORD)).toBeNull();
	});
});
