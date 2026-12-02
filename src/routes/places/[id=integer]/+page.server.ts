import { UPLOAD_DIR } from '$app/env/private';
import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { deletePhotoFiles } from '#lib/server/photos.ts';
import { deletePlace, getPlace } from '#lib/server/places.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	// `params.id` is already a number, thanks to the `integer` matcher (src/params.js).
	const place = getPlace(db, params.id);
	if (!place) error(404, 'Ce lieu n’existe pas (ou plus).');
	return { place };
};

export const actions: Actions = {
	delete: async ({ params }) => {
		const removed = deletePlace(db, params.id);
		if (removed === null) error(404, 'Ce lieu n’existe pas (ou plus).');
		// The database rows are gone (cascade): now the files on disk.
		await deletePhotoFiles(UPLOAD_DIR, removed);
		redirect(303, '/');
	}
};
