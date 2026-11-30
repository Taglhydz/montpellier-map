import { sql } from 'drizzle-orm';
import { check, index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Creation date, filled in by SQLite (stored as a Unix timestamp in seconds). */
const createdAt = () =>
	integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`);

export const users = sqliteTable('users', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	username: text('username').notNull().unique(),
	displayName: text('display_name').notNull(),
	passwordHash: text('password_hash').notNull(),
	createdAt: createdAt()
});

export const sessions = sqliteTable(
	'sessions',
	{
		/** Hash of the session token: the raw token only lives in the user's cookie. */
		id: text('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull()
	},
	(table) => [index('sessions_user_id_idx').on(table.userId)]
);

export const categories = sqliteTable('categories', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	name: text('name').notNull().unique(),
	/** Emoji shown on the map marker and in lists. */
	icon: text('icon').notNull(),
	/** Marker color, as a hex string (#rrggbb). */
	color: text('color').notNull()
});

export const places = sqliteTable(
	'places',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		name: text('name').notNull(),
		categoryId: integer('category_id')
			.notNull()
			.references(() => categories.id),
		lat: real('lat').notNull(),
		lng: real('lng').notNull(),
		address: text('address'),
		createdBy: integer('created_by')
			.notNull()
			.references(() => users.id),
		createdAt: createdAt(),
		updatedAt: integer('updated_at', { mode: 'timestamp' })
			.notNull()
			.default(sql`(unixepoch())`)
			.$onUpdate(() => new Date())
	},
	(table) => [
		index('places_category_id_idx').on(table.categoryId),
		check('places_lat_range', sql`${table.lat} BETWEEN -90 AND 90`),
		check('places_lng_range', sql`${table.lng} BETWEEN -180 AND 180`)
	]
);

export const visits = sqliteTable(
	'visits',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		placeId: integer('place_id')
			.notNull()
			.references(() => places.id, { onDelete: 'cascade' }),
		/** Day of the visit, as an ISO date (YYYY-MM-DD): no time, no time zone. */
		date: text('date').notNull(),
		/** Half-stars: 1 = 0.5 star … 10 = 5 stars. Null while the visit is not rated. */
		rating: integer('rating'),
		comment: text('comment'),
		createdBy: integer('created_by')
			.notNull()
			.references(() => users.id),
		createdAt: createdAt()
	},
	(table) => [
		index('visits_place_id_idx').on(table.placeId),
		check('visits_rating_range', sql`${table.rating} BETWEEN 1 AND 10`),
		check(
			'visits_date_format',
			sql`${table.date} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'`
		)
	]
);

export const photos = sqliteTable(
	'photos',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		visitId: integer('visit_id')
			.notNull()
			.references(() => visits.id, { onDelete: 'cascade' }),
		/** Base name of the files on disk (thumbnail and full size are derived from it). */
		filename: text('filename').notNull().unique(),
		/** Shooting date read from EXIF, when available. */
		takenAt: integer('taken_at', { mode: 'timestamp' }),
		width: integer('width').notNull(),
		height: integer('height').notNull(),
		createdAt: createdAt()
	},
	(table) => [index('photos_visit_id_idx').on(table.visitId)]
);

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Place = typeof places.$inferSelect;
export type NewPlace = typeof places.$inferInsert;
export type Visit = typeof visits.$inferSelect;
export type NewVisit = typeof visits.$inferInsert;
export type Photo = typeof photos.$inferSelect;
