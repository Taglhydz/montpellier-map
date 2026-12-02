import { readFile } from 'node:fs/promises';
import { UPLOAD_DIR } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { photoPath } from '#lib/server/photos.ts';
import { getPhoto } from '#lib/server/visits.ts';
import type { RequestHandler } from './$types';

/**
 * Serves a photo. Like every route, it requires a logged-in user (hooks.server.ts):
 * photos are never public, unlike files in `static/`.
 */
export const GET: RequestHandler = async ({ params }) => {
	const photo = getPhoto(db, params.id);
	if (!photo) error(404, 'Photo introuvable.');

	let file: Buffer;
	try {
		file = await readFile(photoPath(UPLOAD_DIR, photo.filename, params.size));
	} catch {
		error(404, 'Photo introuvable.');
	}

	return new Response(new Uint8Array(file), {
		headers: {
			'Content-Type': 'image/webp',
			'Content-Length': String(file.byteLength),
			// A photo never changes (an edit creates a new file name): the browser keeps it,
			// but only for this user ("private": no shared cache).
			'Cache-Control': 'private, max-age=31536000, immutable'
		}
	});
};
