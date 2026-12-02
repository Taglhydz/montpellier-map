import { applyFilters, parseFilters } from '../filters.ts';
import type { Db } from './db/client.ts';
import { listCategories, listMapPlaces } from './places.ts';

/** What the map and the list pages need: the places matching the filters of the URL. */
export function loadPlaceList(db: Db, url: URL) {
	const filters = parseFilters(url.searchParams);
	const all = listMapPlaces(db);
	return {
		filters,
		places: applyFilters(all, filters),
		total: all.length,
		categories: listCategories(db).map(({ id, name, icon }) => ({ id, name, icon }))
	};
}
