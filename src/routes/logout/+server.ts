import { redirect } from '@sveltejs/kit';
import { deleteSessionCookie, invalidateSession } from '#lib/server/auth/session.ts';
import { db } from '#lib/server/db/index.ts';
import type { RequestHandler } from './$types';

/** Logout is a POST (from a form), so that a simple link or image cannot log someone out. */
export const POST: RequestHandler = ({ locals, cookies }) => {
	if (locals.session) invalidateSession(db, locals.session.id);
	deleteSessionCookie(cookies);
	redirect(303, '/login');
};
