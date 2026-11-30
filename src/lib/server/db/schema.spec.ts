import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { createDb, runMigrations, type Db } from './client.ts';
import { categories, photos, places, sessions, users, visits } from './schema.ts';

let db: Db;

beforeEach(() => {
	db = createDb(':memory:');
	runMigrations(db);
});

function insertUser(username = 'tom') {
	return db
		.insert(users)
		.values({ username, displayName: 'Tom', passwordHash: 'not-a-real-hash' })
		.returning()
		.get();
}

function insertPlace(createdBy: number) {
	const category = db.select().from(categories).limit(1).get()!;
	return db
		.insert(places)
		.values({
			name: 'Place de la Comédie',
			categoryId: category.id,
			lat: 43.6085,
			lng: 3.8797,
			createdBy
		})
		.returning()
		.get();
}

describe('migrations', () => {
	it('seed the default categories', () => {
		const names = db
			.select({ name: categories.name })
			.from(categories)
			.all()
			.map((c) => c.name);

		expect(names).toHaveLength(10);
		expect(names).toContain('Restaurant');
		expect(names).toContain('Plage');
	});

	it('can run twice without failing', () => {
		expect(() => runMigrations(db)).not.toThrow();
		expect(db.select().from(categories).all()).toHaveLength(10);
	});
});

describe('constraints', () => {
	it('fills created_at automatically', () => {
		const user = insertUser();
		expect(user.createdAt).toBeInstanceOf(Date);
	});

	it('refuses two users with the same username', () => {
		insertUser('tom');
		expect(() => insertUser('tom')).toThrow(/UNIQUE/);
	});

	it('refuses a place with an unknown category', () => {
		const user = insertUser();
		expect(() =>
			db
				.insert(places)
				.values({ name: 'X', categoryId: 9999, lat: 43.6, lng: 3.88, createdBy: user.id })
				.run()
		).toThrow(/FOREIGN KEY/);
	});

	it.each([0, 11, -1])('refuses a rating of %i', (rating) => {
		const place = insertPlace(insertUser().id);
		expect(() =>
			db
				.insert(visits)
				.values({ placeId: place.id, date: '2026-11-30', rating, createdBy: place.createdBy })
				.run()
		).toThrow(/CHECK/);
	});

	it('accepts a visit without rating', () => {
		const place = insertPlace(insertUser().id);
		const visit = db
			.insert(visits)
			.values({ placeId: place.id, date: '2026-11-30', createdBy: place.createdBy })
			.returning()
			.get();
		expect(visit.rating).toBeNull();
	});

	it('refuses a date that is not YYYY-MM-DD', () => {
		const place = insertPlace(insertUser().id);
		expect(() =>
			db
				.insert(visits)
				.values({ placeId: place.id, date: '30/11/2026', createdBy: place.createdBy })
				.run()
		).toThrow(/CHECK/);
	});
});

describe('cascading deletes', () => {
	it('deleting a place deletes its visits and their photos', () => {
		const place = insertPlace(insertUser().id);
		const visit = db
			.insert(visits)
			.values({ placeId: place.id, date: '2026-11-30', rating: 9, createdBy: place.createdBy })
			.returning()
			.get();
		db.insert(photos)
			.values({ visitId: visit.id, filename: 'abc', width: 1600, height: 1200 })
			.run();

		db.delete(places).where(eq(places.id, place.id)).run();

		expect(db.select().from(visits).all()).toHaveLength(0);
		expect(db.select().from(photos).all()).toHaveLength(0);
	});

	it('deleting a user deletes their sessions', () => {
		const user = insertUser();
		db.insert(sessions)
			.values({ id: 'hash', userId: user.id, expiresAt: new Date(Date.now() + 60_000) })
			.run();

		db.delete(users).where(eq(users.id, user.id)).run();

		expect(db.select().from(sessions).all()).toHaveLength(0);
	});
});
