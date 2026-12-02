import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from './db/client.ts';
import { categories, photos, users } from './db/schema.ts';
import { createTestDb } from './db/testing.ts';
import type { ProcessedPhoto } from './photos.ts';
import { createPlace, deletePlace, getPlace } from './places.ts';
import { createVisit, deleteVisit, getPhoto, getVisit, updateVisit } from './visits.ts';

let db: Db;
let userId: number;
let placeId: number;

const photo = (filename: string, takenAt: Date | null = null): ProcessedPhoto => ({
	filename,
	width: 1600,
	height: 1200,
	takenAt
});
const visit = { date: '2026-11-20', rating: 8, comment: 'Très bien' };

beforeEach(() => {
	db = createTestDb();
	userId = db
		.insert(users)
		.values({ username: 'tom', displayName: 'Tom', passwordHash: 'x' })
		.returning()
		.get().id;
	const categoryId = db.select().from(categories).limit(1).get()!.id;
	placeId = createPlace(
		db,
		{ name: 'Musée Fabre', categoryId, lat: 43.61, lng: 3.88, address: null },
		userId
	);
});

describe('visits', () => {
	it('creates a visit with its photos, sorted by shooting date', () => {
		const id = createVisit(
			db,
			placeId,
			visit,
			[photo('b', new Date('2026-11-20T15:00:00Z')), photo('a', new Date('2026-11-20T14:00:00Z'))],
			userId
		);

		const saved = getVisit(db, placeId, id);
		expect(saved).toMatchObject({ ...visit, placeId, createdBy: userId });
		expect(saved?.photos.map((p) => p.filename)).toEqual(['a', 'b']);
	});

	it('does not find a visit through another place', () => {
		const id = createVisit(db, placeId, visit, [], userId);
		expect(getVisit(db, placeId + 1, id)).toBeNull();
	});

	it('updates a visit, adds and removes photos', () => {
		const id = createVisit(db, placeId, visit, [photo('old-1'), photo('old-2')], userId);
		const [first] = getVisit(db, placeId, id)!.photos;

		const removed = updateVisit(
			db,
			placeId,
			id,
			{ ...visit, rating: null, comment: null },
			{
				add: [photo('new')],
				removeIds: [first.id]
			}
		);

		expect(removed).toEqual(['old-1']);
		const saved = getVisit(db, placeId, id)!;
		expect(saved).toMatchObject({ rating: null, comment: null });
		expect(saved.photos.map((p) => p.filename).sort()).toEqual(['new', 'old-2']);
	});

	it('cannot remove the photo of another visit', () => {
		const a = createVisit(db, placeId, visit, [photo('of-a')], userId);
		const b = createVisit(db, placeId, visit, [], userId);
		const photoOfA = getVisit(db, placeId, a)!.photos[0];

		expect(updateVisit(db, placeId, b, visit, { add: [], removeIds: [photoOfA.id] })).toEqual([]);
		expect(getPhoto(db, photoOfA.id)).not.toBeNull();
	});

	it('returns null when updating or deleting an unknown visit', () => {
		expect(updateVisit(db, placeId, 404, visit, { add: [], removeIds: [] })).toBeNull();
		expect(deleteVisit(db, placeId, 404)).toBeNull();
	});

	it('deletes a visit and returns the files of its photos', () => {
		const id = createVisit(db, placeId, visit, [photo('x'), photo('y')], userId);

		expect(deleteVisit(db, placeId, id)?.sort()).toEqual(['x', 'y']);
		expect(getVisit(db, placeId, id)).toBeNull();
		expect(db.select().from(photos).all()).toHaveLength(0);
	});
});

describe('place page data', () => {
	it('includes the photos of each visit and the average rating', () => {
		createVisit(db, placeId, { ...visit, date: '2026-10-01', rating: 6 }, [photo('p1')], userId);
		createVisit(db, placeId, { ...visit, date: '2026-11-20', rating: 9 }, [], userId);
		createVisit(db, placeId, { ...visit, date: '2026-11-25', rating: null }, [], userId);

		const place = getPlace(db, placeId)!;

		expect(place.averageRating).toBe(7.5);
		expect(place.ratingCount).toBe(2);
		expect(place.visits.map((v) => v.photos.length)).toEqual([0, 0, 1]);
	});

	it('has no average when no visit is rated', () => {
		createVisit(db, placeId, { ...visit, rating: null }, [], userId);
		expect(getPlace(db, placeId)).toMatchObject({ averageRating: null, ratingCount: 0 });
	});

	it('deleting a place returns the files of all its photos', () => {
		createVisit(db, placeId, visit, [photo('v1')], userId);
		createVisit(db, placeId, visit, [photo('v2')], userId);

		expect(deletePlace(db, placeId)?.sort()).toEqual(['v1', 'v2']);
	});
});
