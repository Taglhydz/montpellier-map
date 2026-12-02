import { sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import type { RequestHandler } from './$types';

/**
 * Health check for Docker: answers "ok" if the server runs and the database responds.
 * Public (see hooks.server.ts), and says nothing about the data.
 */
export const GET: RequestHandler = () => {
	try {
		db.get(sql`select 1`);
		return new Response('ok', { headers: { 'Cache-Control': 'no-store' } });
	} catch {
		return new Response('database unavailable', { status: 503 });
	}
};
