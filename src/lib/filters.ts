/**
 * Filters of the map and the list, stored in the URL (`/?q=plage&statut=a-visiter&note=4`):
 * a filtered view can be bookmarked, shared, and the back button works.
 */
import type { MapPlace } from './map/types.ts';

export type StatusFilter = 'all' | 'to-visit' | 'visited';
export type SortOrder = 'recent' | 'rating' | 'name';

export type Filters = {
	/** Text searched in the name, the address and the category. */
	q: string;
	/** Category ids; empty means all. */
	categories: number[];
	status: StatusFilter;
	/** Minimum average rating in stars (1–5), or null. */
	minStars: number | null;
	sort: SortOrder;
};

export const DEFAULT_FILTERS: Filters = {
	q: '',
	categories: [],
	status: 'all',
	minStars: null,
	sort: 'recent'
};

/** URL names, in French like the rest of the interface. */
const STATUS_PARAM: Record<string, StatusFilter> = { 'a-visiter': 'to-visit', visite: 'visited' };
const SORT_PARAM: Record<string, SortOrder> = { recent: 'recent', note: 'rating', nom: 'name' };

/** Reads the filters from the URL; anything invalid falls back to the default. */
export function parseFilters(params: URLSearchParams): Filters {
	const categories = params
		.getAll('categorie')
		.map(Number)
		.filter((id) => Number.isInteger(id) && id > 0);
	const stars = Number(params.get('note'));

	return {
		q: (params.get('q') ?? '').trim().slice(0, 100),
		categories: [...new Set(categories)],
		status: STATUS_PARAM[params.get('statut') ?? ''] ?? 'all',
		minStars: Number.isInteger(stars) && stars >= 1 && stars <= 5 ? stars : null,
		sort: SORT_PARAM[params.get('tri') ?? ''] ?? 'recent'
	};
}

/** Reads the filters from the fields of the filter form (same names as in the URL). */
export function filtersFromForm(form: FormData): Filters {
	const params = new URLSearchParams();
	for (const [name, value] of form) {
		if (typeof value === 'string') params.append(name, value);
	}
	return parseFilters(params);
}

/** The URL parameters of the filters (defaults are left out to keep URLs short). */
export function filtersToParams(filters: Filters): URLSearchParams {
	const params = new URLSearchParams();
	if (filters.q) params.set('q', filters.q);
	for (const id of filters.categories) params.append('categorie', String(id));
	if (filters.status === 'to-visit') params.set('statut', 'a-visiter');
	if (filters.status === 'visited') params.set('statut', 'visite');
	if (filters.minStars) params.set('note', String(filters.minStars));
	if (filters.sort === 'rating') params.set('tri', 'note');
	if (filters.sort === 'name') params.set('tri', 'nom');
	return params;
}

/** Number of active filters (the sort order and the search text are not counted). */
export function countActiveFilters(filters: Filters): number {
	return (
		(filters.categories.length > 0 ? 1 : 0) +
		(filters.status !== 'all' ? 1 : 0) +
		(filters.minStars ? 1 : 0)
	);
}

/** Lowercase, without accents: "Musée" matches "musee". */
export function normalize(text: string): string {
	return text
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();
}

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

/** Places matching the filters, in the chosen order. */
export function applyFilters(places: MapPlace[], filters: Filters): MapPlace[] {
	const words = normalize(filters.q).split(/\s+/).filter(Boolean);

	const kept = places.filter((place) => {
		if (filters.categories.length > 0 && !filters.categories.includes(place.category.id)) {
			return false;
		}
		if (filters.status === 'to-visit' && place.visitCount > 0) return false;
		if (filters.status === 'visited' && place.visitCount === 0) return false;
		if (filters.minStars) {
			if (place.averageRating === null || place.averageRating < filters.minStars * 2) return false;
		}
		if (words.length > 0) {
			const haystack = normalize(`${place.name} ${place.address ?? ''} ${place.category.name}`);
			if (!words.every((word) => haystack.includes(word))) return false;
		}
		return true;
	});

	const byName = (a: MapPlace, b: MapPlace) => collator.compare(a.name, b.name);
	const compare: Record<SortOrder, (a: MapPlace, b: MapPlace) => number> = {
		name: byName,
		// Most recent visit first; never visited at the end.
		recent: (a, b) => (b.lastVisit ?? '').localeCompare(a.lastVisit ?? '') || byName(a, b),
		// Best average first; not rated at the end.
		rating: (a, b) => (b.averageRating ?? -1) - (a.averageRating ?? -1) || byName(a, b)
	};
	return kept.sort(compare[filters.sort]);
}
