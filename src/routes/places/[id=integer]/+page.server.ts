import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { deletePlace, getPlace } from '#lib/server/places.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	// `params.id` is already a number, thanks to the `integer` matcher (src/params.ts).
	const place = getPlace(db, params.id);
	if (!place) error(404, 'Ce lieu n’existe pas (ou plus).');
	return { place };
};

export const actions: Actions = {
	delete: ({ params }) => {
		if (!deletePlace(db, params.id)) error(404, 'Ce lieu n’existe pas (ou plus).');
		redirect(303, '/');
	}
};
