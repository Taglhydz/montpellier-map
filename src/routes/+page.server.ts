import { db } from '#lib/server/db/index.ts';
import { listMapPlaces } from '#lib/server/places.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	return { places: listMapPlaces(db) };
};
