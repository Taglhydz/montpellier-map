/**
 * Decisions of the service worker, kept as pure functions so they can be unit tested
 * (the service worker itself only wires them to the browser's Cache API).
 */

/**
 * - `asset`: app code and static files, cached at install, never change within a version;
 * - `page`: pages and their data, network first, last copy kept for offline use;
 * - `photo`: photos, cache first (a photo never changes);
 * - `none`: left to the browser (forms sent with POST, map tiles, other sites…).
 */
export type Strategy = 'asset' | 'page' | 'photo' | 'none';

/** Query parameter SvelteKit adds to `__data.json` requests; it says nothing about the content. */
const INVALIDATED_PARAM = 'x-sveltekit-invalidated';

export function chooseStrategy(
	request: { method: string; url: string; mode: string },
	origin: string,
	assets: ReadonlySet<string>
): Strategy {
	if (request.method !== 'GET') return 'none';
	const url = new URL(request.url);
	if (url.origin !== origin) return 'none';
	if (assets.has(url.pathname)) return 'asset';
	if (url.pathname.startsWith('/photos/')) return 'photo';
	if (request.mode === 'navigate' || url.pathname.endsWith('/__data.json')) return 'page';
	return 'none';
}

/** The key a page is stored under: the same page always has the same key. */
export function pageCacheKey(requestUrl: string): string {
	const url = new URL(requestUrl);
	url.searchParams.delete(INVALIDATED_PARAM);
	url.hash = '';
	return url.href;
}

/**
 * The login page is shown after a logout or when the session has expired: the copies of the
 * private pages and photos must then be erased from the phone.
 */
export function isLoginUrl(url: string): boolean {
	const { pathname } = new URL(url);
	return pathname === '/login' || pathname === '/login/__data.json';
}
