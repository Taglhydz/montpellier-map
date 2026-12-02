import { asc, count, eq } from 'drizzle-orm';
import type { MapPlace } from '../map/types.ts';
import type { Db } from './db/client.ts';
import { categories, places, visits } from './db/schema.ts';

/** Every place with its category and number of visits, sorted by name. */
export function listMapPlaces(db: Db): MapPlace[] {
	return db
		.select({
			id: places.id,
			name: places.name,
			lat: places.lat,
			lng: places.lng,
			category: { name: categories.name, icon: categories.icon, color: categories.color },
			visitCount: count(visits.id)
		})
		.from(places)
		.innerJoin(categories, eq(places.categoryId, categories.id))
		.leftJoin(visits, eq(visits.placeId, places.id))
		.groupBy(places.id)
		.orderBy(asc(places.name))
		.all();
}
