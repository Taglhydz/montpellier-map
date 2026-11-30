import { building } from '$app/env';
import type { ServerInit } from '@sveltejs/kit/hooks';
import { runMigrations } from '#lib/server/db/client.ts';
import { db } from '#lib/server/db/index.ts';

/** Runs once when the server starts, before the first request. */
export const init: ServerInit = () => {
	// `vite build` also starts the server to analyse the app: no database work then.
	if (building) return;
	runMigrations(db);
};
