import { describe, expect, it } from 'vitest';
import { chooseStrategy, isLoginUrl, pageCacheKey } from './offline.ts';

const ORIGIN = 'https://app.example';
const assets = new Set(['/_app/immutable/entry/app.js', '/icon.svg']);
const get = (path: string, mode = 'cors') => ({ method: 'GET', url: ORIGIN + path, mode });

describe('chooseStrategy', () => {
	it.each([
		[get('/_app/immutable/entry/app.js'), 'asset'],
		[get('/icon.svg'), 'asset'],
		[get('/photos/12/thumb'), 'photo'],
		[get('/', 'navigate'), 'page'],
		[get('/places/3', 'navigate'), 'page'],
		[get('/places/3/__data.json?x-sveltekit-invalidated=01'), 'page'],
		[get('/some/api'), 'none'],
		[{ method: 'POST', url: ORIGIN + '/places/new', mode: 'navigate' }, 'none'],
		[{ method: 'GET', url: 'https://tile.openstreetmap.org/12/1/2.png', mode: 'cors' }, 'none']
	])('%j → %s', (request, strategy) => {
		expect(chooseStrategy(request, ORIGIN, assets)).toBe(strategy);
	});
});

describe('pageCacheKey', () => {
	it('ignores the SvelteKit invalidation parameter and the hash', () => {
		expect(
			pageCacheKey(`${ORIGIN}/places/__data.json?q=plage&x-sveltekit-invalidated=011#top`)
		).toBe(`${ORIGIN}/places/__data.json?q=plage`);
	});

	it('keeps the filters: two filtered views are two pages', () => {
		expect(pageCacheKey(`${ORIGIN}/?q=plage`)).not.toBe(pageCacheKey(`${ORIGIN}/?q=musee`));
	});
});

describe('isLoginUrl', () => {
	it('recognizes the login page and its data', () => {
		expect(isLoginUrl(`${ORIGIN}/login?redirectTo=%2F`)).toBe(true);
		expect(isLoginUrl(`${ORIGIN}/login/__data.json`)).toBe(true);
		expect(isLoginUrl(`${ORIGIN}/places/1`)).toBe(false);
	});
});
