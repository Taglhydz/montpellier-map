import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { parsePlaceForm, toFormValues } from '#lib/server/place-input.ts';
import { categoryExists, getPlace, listCategories, updatePlace } from '#lib/server/places.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const place = getPlace(db, params.id);
	if (!place) error(404, 'Ce lieu n’existe pas (ou plus).');

	return {
		place: { id: place.id, name: place.name },
		categories: listCategories(db),
		values: toFormValues({ ...place, categoryId: place.category.id })
	};
};

export const actions: Actions = {
	default: async ({ request, params }) => {
		const result = parsePlaceForm(await request.formData());
		if (!result.success) return fail(400, { errors: result.errors, values: result.values });

		if (!categoryExists(db, result.data.categoryId)) {
			return fail(400, {
				errors: { categoryId: 'Choisis une catégorie.' },
				values: { ...toFormValues(result.data), categoryId: '' }
			});
		}

		if (!updatePlace(db, params.id, result.data)) error(404, 'Ce lieu n’existe pas (ou plus).');
		redirect(303, `/places/${params.id}`);
	}
};
