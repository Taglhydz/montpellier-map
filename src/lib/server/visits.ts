import { and, asc, eq, inArray } from 'drizzle-orm';
import type { Db } from './db/client.ts';
import { photos, visits, type Photo, type Visit } from './db/schema.ts';
import type { ProcessedPhoto } from './photos.ts';
import type { VisitInput } from './visit-input.ts';

export type VisitWithPhotos = Visit & { photos: Photo[] };

export function getVisit(db: Db, placeId: number, visitId: number): VisitWithPhotos | null {
	const visit = db
		.select()
		.from(visits)
		.where(and(eq(visits.id, visitId), eq(visits.placeId, placeId)))
		.get();
	if (!visit) return null;
	return { ...visit, photos: listVisitPhotos(db, visitId) };
}

export function listVisitPhotos(db: Db, visitId: number): Photo[] {
	return db
		.select()
		.from(photos)
		.where(eq(photos.visitId, visitId))
		.orderBy(asc(photos.takenAt), asc(photos.id))
		.all();
}

/** Creates a visit with its (already processed) photos, in one transaction. */
export function createVisit(
	db: Db,
	placeId: number,
	input: VisitInput,
	newPhotos: ProcessedPhoto[],
	userId: number
): number {
	return db.transaction((tx) => {
		const { id } = tx
			.insert(visits)
			.values({ ...input, placeId, createdBy: userId })
			.returning({ id: visits.id })
			.get();
		if (newPhotos.length > 0) {
			tx.insert(photos)
				.values(newPhotos.map((photo) => ({ ...photo, visitId: id })))
				.run();
		}
		return id;
	});
}

/**
 * Updates a visit, adds new photos and removes some.
 * Returns the file names of the removed photos (to delete from disk), or null if the visit is unknown.
 */
export function updateVisit(
	db: Db,
	placeId: number,
	visitId: number,
	input: VisitInput,
	changes: { add: ProcessedPhoto[]; removeIds: number[] }
): string[] | null {
	return db.transaction((tx) => {
		const updated = tx
			.update(visits)
			.set(input)
			.where(and(eq(visits.id, visitId), eq(visits.placeId, placeId)))
			.run();
		if (updated.changes === 0) return null;

		let removed: string[] = [];
		if (changes.removeIds.length > 0) {
			// Only photos of this visit: an id from another visit is ignored.
			removed = tx
				.delete(photos)
				.where(and(eq(photos.visitId, visitId), inArray(photos.id, changes.removeIds)))
				.returning({ filename: photos.filename })
				.all()
				.map((photo) => photo.filename);
		}
		if (changes.add.length > 0) {
			tx.insert(photos)
				.values(changes.add.map((photo) => ({ ...photo, visitId })))
				.run();
		}
		return removed;
	});
}

/** Deletes a visit and its photos. Returns their file names, or null if the visit is unknown. */
export function deleteVisit(db: Db, placeId: number, visitId: number): string[] | null {
	return db.transaction((tx) => {
		const filenames = tx
			.select({ filename: photos.filename })
			.from(photos)
			.where(eq(photos.visitId, visitId))
			.all()
			.map((photo) => photo.filename);
		const deleted = tx
			.delete(visits)
			.where(and(eq(visits.id, visitId), eq(visits.placeId, placeId)))
			.run();
		return deleted.changes > 0 ? filenames : null;
	});
}

export function getPhoto(db: Db, id: number): Photo | null {
	return db.select().from(photos).where(eq(photos.id, id)).get() ?? null;
}
