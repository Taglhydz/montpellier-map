import { describe, expect, it } from 'vitest';
import { exifDay } from './photo-date.ts';

describe('exifDay', () => {
	it('turns an EXIF date into a day', () => {
		expect(exifDay('2026:11:20 14:30:00')).toBe('2026-11-20');
	});

	it.each([undefined, null, 42, '', 'hier', '0000:00:00 00:00:00'])('ignores %j', (raw) => {
		expect(exifDay(raw)).toBeNull();
	});
});
