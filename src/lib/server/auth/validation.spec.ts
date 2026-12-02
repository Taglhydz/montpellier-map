import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from './redirect.ts';
import { normalizeUsername, validatePassword, validateUsername } from './validation.ts';

describe('usernames', () => {
	it('are normalized to lowercase without surrounding spaces', () => {
		expect(normalizeUsername('  Tom ')).toBe('tom');
	});

	it.each(['tom', 'tom_v', 'ma-moitie', 'a1b'])('accepts %s', (username) => {
		expect(validateUsername(username)).toBeNull();
	});

	it.each(['to', 'Tom', 'tom vaillant', 'tom@mail', 'a'.repeat(33)])('rejects %s', (username) => {
		expect(validateUsername(username)).toEqual(expect.any(String));
	});
});

describe('passwords', () => {
	it('must be at least 10 characters long', () => {
		expect(validatePassword('123456789')).toMatch(/au moins 10/);
		expect(validatePassword('1234567890')).toBeNull();
	});

	it('must not be absurdly long', () => {
		expect(validatePassword('x'.repeat(257))).toMatch(/au plus 256/);
	});
});

describe('safeRedirectPath', () => {
	it('keeps a path of the site', () => {
		expect(safeRedirectPath('/places/42?tab=photos')).toBe('/places/42?tab=photos');
	});

	it.each([null, '', 'https://evil.example', '//evil.example', '/\\evil.example', 'places'])(
		'falls back to the home page for %s',
		(target) => {
			expect(safeRedirectPath(target)).toBe('/');
		}
	);
});
