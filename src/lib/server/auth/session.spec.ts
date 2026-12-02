import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '../db/client.ts';
import { sessions, users } from '../db/schema.ts';
import { createTestDb } from '../db/testing.ts';
import {
	createSession,
	generateSessionToken,
	hashSessionToken,
	invalidateSession,
	invalidateUserSessions,
	SESSION_DURATION_MS,
	validateSessionToken
} from './session.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const start = new Date('2026-12-01T12:00:00Z');
const later = (days: number) => new Date(start.getTime() + days * DAY_MS);

let db: Db;
let userId: number;

beforeEach(() => {
	db = createTestDb();
	userId = db
		.insert(users)
		.values({ username: 'tom', displayName: 'Tom', passwordHash: 'x' })
		.returning()
		.get().id;
});

describe('session tokens', () => {
	it('are random and URL-safe', () => {
		const a = generateSessionToken();
		expect(a).toMatch(/^[A-Za-z0-9_-]{27}$/);
		expect(a).not.toBe(generateSessionToken());
	});

	it('are stored hashed, never in clear', () => {
		const token = generateSessionToken();
		createSession(db, token, userId, start);

		const [stored] = db.select().from(sessions).all();
		expect(stored.id).toBe(hashSessionToken(token));
		expect(stored.id).not.toContain(token);
	});
});

describe('validateSessionToken', () => {
	it('returns the user of a valid session, without the password hash', () => {
		const token = generateSessionToken();
		createSession(db, token, userId, start);

		const result = validateSessionToken(db, token, later(1));

		expect(result.user).toEqual({ id: userId, username: 'tom', displayName: 'Tom' });
		expect(result.renewed).toBe(false);
	});

	it('rejects an unknown token', () => {
		expect(validateSessionToken(db, 'unknown', start).user).toBeNull();
	});

	it('rejects and deletes an expired session', () => {
		const token = generateSessionToken();
		createSession(db, token, userId, start);

		expect(validateSessionToken(db, token, later(31)).user).toBeNull();
		expect(db.select().from(sessions).all()).toHaveLength(0);
	});

	it('pushes back the expiry of a session used with less than 15 days left', () => {
		const token = generateSessionToken();
		createSession(db, token, userId, start);

		const result = validateSessionToken(db, token, later(20));

		expect(result.renewed).toBe(true);
		const expected = later(20).getTime() + SESSION_DURATION_MS;
		expect(result.session?.expiresAt.getTime()).toBe(expected);
		// Timestamps are stored in seconds.
		const [stored] = db.select().from(sessions).all();
		expect(stored.expiresAt.getTime()).toBe(Math.floor(expected / 1000) * 1000);
	});
});

describe('invalidation', () => {
	it('logout deletes the session', () => {
		const token = generateSessionToken();
		const session = createSession(db, token, userId, start);

		invalidateSession(db, session.id);

		expect(validateSessionToken(db, token, start).user).toBeNull();
	});

	it('can delete all the sessions of a user (e.g. after a password change)', () => {
		createSession(db, generateSessionToken(), userId, start);
		createSession(db, generateSessionToken(), userId, start);

		invalidateUserSessions(db, userId);

		expect(db.select().from(sessions).all()).toHaveLength(0);
	});
});
