import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from './db/client.ts';
import { categories, places, users, visits } from './db/schema.ts';
import { createTestDb } from './db/testing.ts';
import {
	categoryExists,
	createPlace,
	deletePlace,
	getPlace,
	listCategories,
	listMapPlaces,
	updatePlace
} from './places.ts';

let db: Db;
let userId: number;
let categoryId: number;

beforeEach(() => {
	db = createTestDb();
	userId = db
		.insert(users)
		.values({ username: 'tom', displayName: 'Tom', passwordHash: 'x' })
		.returning()
		.get().id;
	categoryId = db.select().from(categories).limit(1).get()!.id;
});

function insertPlace(name: string) {
	return db
		.insert(places)
		.values({ name, categoryId, lat: 43.61, lng: 3.87, createdBy: userId })
		.returning()
		.get();
}

function insertVisit(placeId: number) {
	db.insert(visits).values({ placeId, date: '2026-12-01', createdBy: userId }).run();
}

describe('listMapPlaces', () => {
	it('returns nothing when there is no place', () => {
		expect(listMapPlaces(db)).toEqual([]);
	});

	it('returns each place once, with its category and number of visits', () => {
		const visited = insertPlace('Musée Fabre');
		insertPlace('Plage du Grand Travers');
		insertVisit(visited.id);
		insertVisit(visited.id);

		const result = listMapPlaces(db);

		expect(result).toHaveLength(2);
		expect(result[0]).toMatchObject({
			name: 'Musée Fabre',
			visitCount: 2,
			category: { name: 'Restaurant', icon: '🍽️', color: '#e4572e' }
		});
		expect(result[1]).toMatchObject({ name: 'Plage du Grand Travers', visitCount: 0 });
	});

	it('sorts the places by name', () => {
		insertPlace('Zoo de Lunaret');
		insertPlace('Arceaux');

		expect(listMapPlaces(db).map((p) => p.name)).toEqual(['Arceaux', 'Zoo de Lunaret']);
	});
});

const input = {
	name: 'Promenade du Peyrou',
	lat: 43.611,
	lng: 3.8705,
	address: 'Place Royale du Peyrou 34000 Montpellier'
};

describe('place CRUD', () => {
	it('creates a place and reads it back with its category and author', () => {
		const id = createPlace(db, { ...input, categoryId }, userId);

		expect(getPlace(db, id)).toMatchObject({
			id,
			name: 'Promenade du Peyrou',
			address: 'Place Royale du Peyrou 34000 Montpellier',
			category: { id: categoryId, name: 'Restaurant' },
			createdBy: 'Tom',
			visits: []
		});
	});

	it('returns null for an unknown place', () => {
		expect(getPlace(db, 404)).toBeNull();
	});

	it('lists the visits of a place, most recent first, with their author', () => {
		const id = createPlace(db, { ...input, categoryId }, userId);
		db.insert(visits)
			.values({ placeId: id, date: '2026-10-01', rating: 6, createdBy: userId })
			.run();
		db.insert(visits)
			.values({ placeId: id, date: '2026-11-15', comment: 'Top', createdBy: userId })
			.run();

		expect(getPlace(db, id)?.visits).toMatchObject([
			{ date: '2026-11-15', comment: 'Top', rating: null, createdBy: 'Tom' },
			{ date: '2026-10-01', rating: 6 }
		]);
	});

	it('updates a place', () => {
		const id = createPlace(db, { ...input, categoryId }, userId);

		expect(updatePlace(db, id, { ...input, categoryId, name: 'Le Peyrou', address: null })).toBe(
			true
		);
		expect(getPlace(db, id)).toMatchObject({ name: 'Le Peyrou', address: null });
	});

	it('reports when the place to update or delete does not exist', () => {
		expect(updatePlace(db, 404, { ...input, categoryId })).toBe(false);
		expect(deletePlace(db, 404)).toBeNull();
	});

	it('deletes a place and its visits', () => {
		const id = createPlace(db, { ...input, categoryId }, userId);
		insertVisit(id);

		expect(deletePlace(db, id)).toEqual([]);
		expect(getPlace(db, id)).toBeNull();
		expect(db.select().from(visits).all()).toHaveLength(0);
	});
});

describe('categories', () => {
	it('lists the 10 default categories', () => {
		expect(listCategories(db)).toHaveLength(10);
	});

	it('knows which categories exist', () => {
		expect(categoryExists(db, categoryId)).toBe(true);
		expect(categoryExists(db, 999)).toBe(false);
	});
});
