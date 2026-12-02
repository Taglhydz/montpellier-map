import { describe, expect, it } from 'vitest';
import { describeRating, formatDate, formatDay, formatStars } from './format.ts';

describe('formatDay', () => {
	it('writes a day in French', () => {
		expect(formatDay('2026-12-02')).toBe('2 décembre 2026');
	});

	it('never shifts the day, whatever the time zone', () => {
		expect(formatDay('2026-01-01')).toBe('1 janvier 2026');
	});
});

describe('formatDate', () => {
	it('uses the French time zone', () => {
		// 23:30 UTC on Dec 31 is already Jan 1 in Paris.
		expect(formatDate(new Date('2026-12-31T23:30:00Z'))).toBe('1 janvier 2027');
	});
});

describe('ratings', () => {
	it.each([
		[1, '½', '0,5 sur 5'],
		[2, '★', '1 sur 5'],
		[7, '★★★½', '3,5 sur 5'],
		[10, '★★★★★', '5 sur 5']
	])('%i half-stars → %s (%s)', (rating, stars, description) => {
		expect(formatStars(rating)).toBe(stars);
		expect(describeRating(rating)).toBe(description);
	});
});
