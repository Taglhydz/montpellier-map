import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from './db/client.ts';
import { categories, places, users, visits } from './db/schema.ts';
import { createTestDb } from './db/testing.ts';
import { listMapPlaces } from './places.ts';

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
