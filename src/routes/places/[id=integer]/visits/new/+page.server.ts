import { UPLOAD_DIR } from '$app/env/private';
import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { deletePhotoFiles, PhotoError, processUploads } from '#lib/server/photos.ts';
import { getPlace } from '#lib/server/places.ts';
import { parseVisitForm, toVisitFormValues } from '#lib/server/visit-input.ts';
import { createVisit } from '#lib/server/visits.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const place = getPlace(db, params.id);
	if (!place) error(404, 'Ce lieu n’existe pas (ou plus).');
	return { place: { id: place.id, name: place.name } };
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		if (!getPlace(db, params.id)) error(404, 'Ce lieu n’existe pas (ou plus).');

		const result = parseVisitForm(await request.formData());
		if (!result.success) return fail(400, { errors: result.errors, values: result.values });

		let photos;
		try {
			photos = await processUploads(result.photos, UPLOAD_DIR);
		} catch (cause) {
			if (!(cause instanceof PhotoError)) throw cause;
			return fail(400, {
				errors: { photos: cause.message },
				values: toVisitFormValues(result.data)
			});
		}

		try {
			createVisit(db, params.id, result.data, photos, locals.user!.id);
		} catch (cause) {
			// The visit was not saved: its photos must not stay on disk.
			await deletePhotoFiles(
				UPLOAD_DIR,
				photos.map((photo) => photo.filename)
			);
			throw cause;
		}
		redirect(303, `/places/${params.id}`);
	}
};
