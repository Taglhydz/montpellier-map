import { db } from '#lib/server/db/index.ts';
import { loadPlaceList } from '#lib/server/place-list.ts';
import type { PageServerLoad } from './$types';

/** Same data as the map, shown as a list (same filters, same URL parameters). */
export const load: PageServerLoad = ({ url }) => loadPlaceList(db, url);
