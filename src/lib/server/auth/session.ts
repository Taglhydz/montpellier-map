import { createHash, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Cookies } from '@sveltejs/kit';
import type { Db } from '../db/client.ts';
import { sessions, users, type Session, type User } from '../db/schema.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
/** A session lasts 30 days… */
export const SESSION_DURATION_MS = 30 * DAY_MS;
/** …and is pushed back to 30 days when used with less than 15 days left. */
const SESSION_RENEW_THRESHOLD_MS = 15 * DAY_MS;

export const SESSION_COOKIE = 'session';

/** User data that can safely be sent to the pages (no password hash). */
export type SessionUser = Pick<User, 'id' | 'username' | 'displayName'>;

export type SessionValidation =
	| { session: Session; user: SessionUser; renewed: boolean }
	| { session: null; user: null; renewed: false };

/** Random token stored in the cookie (160 bits). */
export function generateSessionToken(): string {
	return randomBytes(20).toString('base64url');
}

/**
 * Only the SHA-256 of the token is stored: someone reading the database
 * cannot reuse the sessions it contains.
 */
export function hashSessionToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

export function createSession(db: Db, token: string, userId: number, now = new Date()): Session {
	return db
		.insert(sessions)
		.values({
			id: hashSessionToken(token),
			userId,
			expiresAt: new Date(now.getTime() + SESSION_DURATION_MS)
		})
		.returning()
		.get();
}

export function validateSessionToken(db: Db, token: string, now = new Date()): SessionValidation {
	const sessionId = hashSessionToken(token);
	const row = db
		.select({
			session: sessions,
			user: { id: users.id, username: users.username, displayName: users.displayName }
		})
		.from(sessions)
		.innerJoin(users, eq(sessions.userId, users.id))
		.where(eq(sessions.id, sessionId))
		.get();

	if (!row) return { session: null, user: null, renewed: false };

	const { session, user } = row;
	const timeLeft = session.expiresAt.getTime() - now.getTime();

	if (timeLeft <= 0) {
		invalidateSession(db, session.id);
		return { session: null, user: null, renewed: false };
	}

	if (timeLeft < SESSION_RENEW_THRESHOLD_MS) {
		session.expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);
		db.update(sessions)
			.set({ expiresAt: session.expiresAt })
			.where(eq(sessions.id, session.id))
			.run();
		return { session, user, renewed: true };
	}

	return { session, user, renewed: false };
}

export function invalidateSession(db: Db, sessionId: string): void {
	db.delete(sessions).where(eq(sessions.id, sessionId)).run();
}

export function invalidateUserSessions(db: Db, userId: number): void {
	db.delete(sessions).where(eq(sessions.userId, userId)).run();
}

export function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date): void {
	// SvelteKit already sets httpOnly, and secure outside of the dev server.
	cookies.set(SESSION_COOKIE, token, { path: '/', sameSite: 'lax', expires: expiresAt });
}

export function deleteSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
