// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { Session } from '#lib/server/db/schema.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			/** Logged-in user, filled in by `hooks.server.ts` for every request. */
			user: SessionUser | null;
			session: Session | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
