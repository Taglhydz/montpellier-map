import { building } from '$app/env';
import { redirect } from '@sveltejs/kit';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import {
	deleteSessionCookie,
	SESSION_COOKIE,
	setSessionCookie,
	validateSessionToken
} from '#lib/server/auth/session.ts';
import { runMigrations } from '#lib/server/db/client.ts';
import { db } from '#lib/server/db/index.ts';

/**
 * Pages reachable without being logged in: logout too (so that an expired session can still log
 * out), and the health check used by Docker.
 */
const PUBLIC_PATHS = new Set(['/login', '/logout', '/healthz']);

/** Runs once when the server starts, before the first request. */
export const init: ServerInit = () => {
	// `vite build` also starts the server to analyse the app: no database work then.
	if (building) return;
	runMigrations(db);
};

/** Runs for every request: finds the logged-in user, and keeps visitors out of private pages. */
export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	const { session, user, renewed } = token
		? validateSessionToken(db, token)
		: ({ session: null, user: null, renewed: false } as const);

	if (token && session && renewed) setSessionCookie(event.cookies, token, session.expiresAt);
	if (token && !session) deleteSessionCookie(event.cookies);

	event.locals.user = user;
	event.locals.session = session;

	if (!user && !PUBLIC_PATHS.has(event.url.pathname)) {
		const target = event.url.pathname + event.url.search;
		redirect(303, target === '/' ? '/login' : `/login?redirectTo=${encodeURIComponent(target)}`);
	}

	return resolve(event);
};
