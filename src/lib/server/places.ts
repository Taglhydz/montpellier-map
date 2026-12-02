import { asc, avg, count, desc, eq, inArray, max } from 'drizzle-orm';
import type { MapPlace } from '../map/types.ts';
import type { Db } from './db/client.ts';
import {
	categories,
	photos,
	places,
	users,
	visits,
	type Category,
	type Photo
} from './db/schema.ts';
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
	/** Average of the rated visits (1–10 half-stars), null if none is rated. */
	averageRating: number | null;
	ratingCount: number;
	visits: {
		id: number;
		date: string;
		rating: number | null;
		comment: string | null;
		createdBy: string;
		photos: Pick<Photo, 'id' | 'width' | 'height'>[];
	}[];
};

/** Every place with its category, number of visits, average rating and last visit, by name. */
export function listMapPlaces(db: Db): MapPlace[] {
	return (
		db
			.select({
				id: places.id,
				name: places.name,
				lat: places.lat,
				lng: places.lng,
				address: places.address,
				category: {
					id: categories.id,
					name: categories.name,
					icon: categories.icon,
					color: categories.color
				},
				visitCount: count(visits.id),
				averageRating: avg(visits.rating),
				lastVisit: max(visits.date)
			})
			.from(places)
			.innerJoin(categories, eq(places.categoryId, categories.id))
			.leftJoin(visits, eq(visits.placeId, places.id))
			.groupBy(places.id)
			.orderBy(asc(places.name))
			.all()
			// SQLite's AVG() comes back as a string through Drizzle: turn it into a number.
			.map((place) => ({
				...place,
				averageRating: place.averageRating === null ? null : Number(place.averageRating)
			}))
	);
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

	const visitPhotos =
		placeVisits.length === 0
			? []
			: db
					.select({
						id: photos.id,
						visitId: photos.visitId,
						width: photos.width,
						height: photos.height
					})
					.from(photos)
					.where(
						inArray(
							photos.visitId,
							placeVisits.map((visit) => visit.id)
						)
					)
					.orderBy(asc(photos.takenAt), asc(photos.id))
					.all();

	const ratings = db
		.select({ average: avg(visits.rating), count: count(visits.rating) })
		.from(visits)
		.where(eq(visits.placeId, id))
		.get();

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
		averageRating: ratings?.average == null ? null : Number(ratings.average),
		ratingCount: ratings?.count ?? 0,
		visits: placeVisits.map((visit) => ({
			...visit,
			photos: visitPhotos
				.filter((photo) => photo.visitId === visit.id)
				.map(({ id: photoId, width, height }) => ({ id: photoId, width, height }))
		}))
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

/**
 * Deletes a place with its visits and their photos (cascade).
 * Returns the file names of the deleted photos (to remove from disk), or null if it did not exist.
 */
export function deletePlace(db: Db, id: number): string[] | null {
	return db.transaction((tx) => {
		const filenames = tx
			.select({ filename: photos.filename })
			.from(photos)
			.innerJoin(visits, eq(photos.visitId, visits.id))
			.where(eq(visits.placeId, id))
			.all()
			.map((photo) => photo.filename);
		const deleted = tx.delete(places).where(eq(places.id, id)).run();
		return deleted.changes > 0 ? filenames : null;
	});
}
