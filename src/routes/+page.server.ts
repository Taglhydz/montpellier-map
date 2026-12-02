import { db } from '#lib/server/db/index.ts';
import { loadPlaceList } from '#lib/server/place-list.ts';
import type { PageServerLoad } from './$types';

// The filters live in the URL: SvelteKit re-runs this load each time the query string changes.
export const load: PageServerLoad = ({ url }) => loadPlaceList(db, url);
