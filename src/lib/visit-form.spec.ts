import { describe, expect, it } from 'vitest';
import { todayInFrance } from './visit-form.ts';

describe('todayInFrance', () => {
	it('uses the French day, not the UTC one', () => {
		// 23:30 UTC on Dec 31 is already Jan 1 in Paris.
		expect(todayInFrance(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01');
	});
});
