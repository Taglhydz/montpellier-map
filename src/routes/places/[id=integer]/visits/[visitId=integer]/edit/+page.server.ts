import { UPLOAD_DIR } from '$app/env/private';
import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { deletePhotoFiles, PhotoError, processUploads } from '#lib/server/photos.ts';
import { getPlace } from '#lib/server/places.ts';
import { parseVisitForm, toVisitFormValues } from '#lib/server/visit-input.ts';
import { deleteVisit, getVisit, updateVisit } from '#lib/server/visits.ts';
import type { Actions, PageServerLoad } from './$types';

const NOT_FOUND = 'Cette visite n’existe pas (ou plus).';

export const load: PageServerLoad = ({ params }) => {
	const place = getPlace(db, params.id);
	const visit = getVisit(db, params.id, params.visitId);
	if (!place || !visit) error(404, NOT_FOUND);

	return {
		place: { id: place.id, name: place.name },
		photos: visit.photos.map((photo) => ({ id: photo.id })),
		values: toVisitFormValues(visit)
	};
};

/** Ids ticked in the "Supprimer" checkboxes. */
function removedPhotoIds(form: FormData): number[] {
	return form
		.getAll('removePhotos')
		.map(Number)
		.filter((id) => Number.isInteger(id) && id > 0);
}

export const actions: Actions = {
	update: async ({ request, params }) => {
		const form = await request.formData();
		const result = parseVisitForm(form);
		if (!result.success) return fail(400, { errors: result.errors, values: result.values });

		let added;
		try {
			added = await processUploads(result.photos, UPLOAD_DIR);
		} catch (cause) {
			if (!(cause instanceof PhotoError)) throw cause;
			return fail(400, {
				errors: { photos: cause.message },
				values: toVisitFormValues(result.data)
			});
		}

		const removed = updateVisit(db, params.id, params.visitId, result.data, {
			add: added,
			removeIds: removedPhotoIds(form)
		});
		if (removed === null) {
			await deletePhotoFiles(
				UPLOAD_DIR,
				added.map((photo) => photo.filename)
			);
			error(404, NOT_FOUND);
		}
		await deletePhotoFiles(UPLOAD_DIR, removed);
		redirect(303, `/places/${params.id}`);
	},

	delete: async ({ params }) => {
		const removed = deleteVisit(db, params.id, params.visitId);
		if (removed === null) error(404, NOT_FOUND);
		await deletePhotoFiles(UPLOAD_DIR, removed);
		redirect(303, `/places/${params.id}`);
	}
};
