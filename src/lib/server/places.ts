import { asc, count, desc, eq } from 'drizzle-orm';
import type { MapPlace } from '../map/types.ts';
import type { Db } from './db/client.ts';
import { categories, places, users, visits, type Category } from './db/schema.ts';
import type { PlaceInput } from './place-input.ts';

export type PlaceDetails = {
	id: number;
	name: string;
	lat: number;
	lng: number;
	address: string | null;
	category: Category;
	createdBy: string;
	createdAt: Date;
	visits: {
		id: number;
		date: string;
		rating: number | null;
		comment: string | null;
		createdBy: string;
	}[];
};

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

export function listCategories(db: Db): Category[] {
	return db.select().from(categories).orderBy(asc(categories.id)).all();
}

export function categoryExists(db: Db, id: number): boolean {
	return (
		db.select({ id: categories.id }).from(categories).where(eq(categories.id, id)).get() !==
		undefined
	);
}

/** A place with everything its page shows, or null if it does not exist. */
export function getPlace(db: Db, id: number): PlaceDetails | null {
	const row = db
		.select({ place: places, category: categories, createdBy: users.displayName })
		.from(places)
		.innerJoin(categories, eq(places.categoryId, categories.id))
		.innerJoin(users, eq(places.createdBy, users.id))
		.where(eq(places.id, id))
		.get();
	if (!row) return null;

	const placeVisits = db
		.select({
			id: visits.id,
			date: visits.date,
			rating: visits.rating,
			comment: visits.comment,
			createdBy: users.displayName
		})
		.from(visits)
		.innerJoin(users, eq(visits.createdBy, users.id))
		.where(eq(visits.placeId, id))
		.orderBy(desc(visits.date), desc(visits.id))
		.all();

	const { place, category, createdBy } = row;
	return {
		id: place.id,
		name: place.name,
		lat: place.lat,
		lng: place.lng,
		address: place.address,
		category,
		createdBy,
		createdAt: place.createdAt,
		visits: placeVisits
	};
}

/** Creates a place and returns its id. */
export function createPlace(db: Db, input: PlaceInput, userId: number): number {
	return db
		.insert(places)
		.values({ ...input, createdBy: userId })
		.returning({ id: places.id })
		.get().id;
}

/** Returns false if the place does not exist. */
export function updatePlace(db: Db, id: number, input: PlaceInput): boolean {
	return db.update(places).set(input).where(eq(places.id, id)).run().changes > 0;
}

/** Deletes a place with its visits and their photos (cascade). Returns false if it did not exist. */
export function deletePlace(db: Db, id: number): boolean {
	return db.delete(places).where(eq(places.id, id)).run().changes > 0;
}
