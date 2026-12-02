import { fail, redirect } from '@sveltejs/kit';
import { authenticate } from '#lib/server/auth/login.ts';
import { LoginRateLimiter } from '#lib/server/auth/rate-limit.ts';
import { safeRedirectPath } from '#lib/server/auth/redirect.ts';
import { createSession, generateSessionToken, setSessionCookie } from '#lib/server/auth/session.ts';
import { normalizeUsername } from '#lib/server/auth/validation.ts';
import { db } from '#lib/server/db/index.ts';
import type { Actions, PageServerLoad } from './$types';

/** 5 failed attempts per username within 15 minutes, then wait. */
const rateLimiter = new LoginRateLimiter();

/** Text value of a form field (a file field or a missing one gives an empty string). */
function getText(form: FormData, name: string): string {
	const value = form.get(name);
	return typeof value === 'string' ? value : '';
}

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, safeRedirectPath(url.searchParams.get('redirectTo')));
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const username = getText(form, 'username');
		const password = getText(form, 'password');

		if (!username || !password) {
			return fail(400, { username, message: 'Renseigne ton identifiant et ton mot de passe.' });
		}

		// Counted per username: behind the HTTPS proxy, every request comes from the same IP.
		const key = normalizeUsername(username);
		const retryAfter = rateLimiter.retryAfter(key);
		if (retryAfter > 0) {
			const minutes = Math.ceil(retryAfter / 60_000);
			return fail(429, {
				username,
				message: `Trop de tentatives. Réessaie dans ${minutes} minute${minutes > 1 ? 's' : ''}.`
			});
		}

		const user = await authenticate(db, username, password);
		if (!user) {
			rateLimiter.recordFailure(key);
			return fail(400, { username, message: 'Identifiant ou mot de passe incorrect.' });
		}

		rateLimiter.reset(key);
		const token = generateSessionToken();
		const session = createSession(db, token, user.id);
		setSessionCookie(cookies, token, session.expiresAt);

		redirect(303, safeRedirectPath(url.searchParams.get('redirectTo')));
	}
};
