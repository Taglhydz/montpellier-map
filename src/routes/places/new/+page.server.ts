import { fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { parsePlaceForm, toFormValues } from '#lib/server/place-input.ts';
import { categoryExists, createPlace, listCategories } from '#lib/server/places.ts';
import { isInZone } from '#lib/zone.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	// `/places/new?lat=…&lng=…` opens the form with that point already chosen.
	const lat = Number(url.searchParams.get('lat'));
	const lng = Number(url.searchParams.get('lng'));
	const hasPoint = url.searchParams.has('lat') && isInZone({ lat, lng });

	return {
		categories: listCategories(db),
		initial: hasPoint ? { lat: String(lat), lng: String(lng) } : {}
	};
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const result = parsePlaceForm(await request.formData());
		if (!result.success) return fail(400, { errors: result.errors, values: result.values });

		if (!categoryExists(db, result.data.categoryId)) {
			return fail(400, {
				errors: { categoryId: 'Choisis une catégorie.' },
				values: { ...toFormValues(result.data), categoryId: '' }
			});
		}

		// The hook guarantees a logged-in user on every page except /login.
		const id = createPlace(db, result.data, locals.user!.id);
		redirect(303, `/places/${id}`);
	}
};
