/**
 * Service worker: what makes the app installable and usable without network.
 *
 * - App code (JS, CSS) and static files: cached at install, replaced at each new version.
 * - Pages and their data: network first, so the data is always fresh; the last copy of each
 *   page is kept, and shown when there is no network (e.g. on a beach without coverage).
 * - Photos: from the cache first, they never change.
 * - Privacy: as soon as the login page shows up (logout, expired session), the copies of the
 *   private pages and photos are erased from the phone.
 *
 * The decisions themselves are in src/lib/offline.ts (unit tested).
 */
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self as sw } from '$app/service-worker';
import { chooseStrategy, isLoginUrl, pageCacheKey } from '../lib/offline.ts';

/** Versioned: a new deployment starts with fresh copies (old pages reference old JS files). */
const ASSETS_CACHE = `assets-${version}`;
const PAGES_CACHE = `pages-${version}`;
/** Not versioned: a photo stays the same across deployments. */
const PHOTOS_CACHE = 'photos';
/** Enough for the photos usually looked at, without filling the phone. */
const MAX_CACHED_PHOTOS = 300;

/** Absolute paths (/_app/…, /icon.svg…): the manifest gives them relative to the app root. */
const ASSETS = new Set(
	[...immutable, ...assets].map((file) => new URL(file.path, sw.location.href).pathname)
);

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(ASSETS_CACHE)
			.then((cache) => cache.addAll([...ASSETS]))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	const current = new Set([ASSETS_CACHE, PAGES_CACHE, PHOTOS_CACHE]);
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => !current.has(key)).map((key) => caches.delete(key)))
			)
			.then(() => sw.clients.claim())
	);
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	const strategy = chooseStrategy(request, sw.location.origin, ASSETS);

	if (strategy === 'asset') {
		event.respondWith(fromCacheFirst(ASSETS_CACHE, request));
	} else if (strategy === 'photo') {
		event.respondWith(photo(request));
	} else if (strategy === 'page') {
		event.respondWith(page(request));
	}
});

async function fromCacheFirst(cacheName: string, request: Request): Promise<Response> {
	const cached = await caches.match(request, { cacheName });
	return cached ?? fetch(request);
}

async function photo(request: Request): Promise<Response> {
	const cache = await caches.open(PHOTOS_CACHE);
	const cached = await cache.match(request);
	if (cached) return cached;

	const response = await fetch(request);
	// Not if the session expired: the server then answers with the login page.
	if (response.ok && !response.redirected) {
		await cache.put(request, response.clone());
		await trim(cache, MAX_CACHED_PHOTOS);
	}
	return response;
}

async function page(request: Request): Promise<Response> {
	const key = pageCacheKey(request.url);
	try {
		const response = await fetch(request);
		if (isLoginUrl(response.url)) {
			await forgetPrivateData();
		} else if (response.ok) {
			const cache = await caches.open(PAGES_CACHE);
			await cache.put(key, response.clone());
		}
		return response;
	} catch {
		// No network: the last copy of this page, if it was seen before.
		const cached = await caches.match(key, { cacheName: PAGES_CACHE });
		if (cached) return cached;
		return request.mode === 'navigate'
			? offlinePage()
			: new Response('Hors ligne', { status: 503 });
	}
}

async function forgetPrivateData() {
	await Promise.all([caches.delete(PAGES_CACHE), caches.delete(PHOTOS_CACHE)]);
}

/** Keeps only the most recent `max` entries (the Cache API lists them oldest first). */
async function trim(cache: Cache, max: number) {
	const keys = await cache.keys();
	await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
}

/** Shown when a page that was never seen is opened without network. */
function offlinePage(): Response {
	const html = `<!doctype html>
<html lang="fr">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<meta name="theme-color" content="#1f6f8b" />
	<title>Hors ligne · Montpellier Map</title>
	<style>
		body { font-family: system-ui, sans-serif; display: grid; place-items: center;
			min-height: 100vh; margin: 0; padding: 1rem; text-align: center; color: #1c1c1c; }
		h1 { color: #1f6f8b; }
		p { max-width: 22rem; }
		a, button { font: inherit; padding: 0.7rem 1.2rem; border: none; border-radius: 0.5rem;
			background: #1f6f8b; color: white; text-decoration: none; cursor: pointer; }
		.links { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
		a { background: white; color: #1f6f8b; border: 1px solid #1f6f8b; }
	</style>
</head>
<body>
	<main>
		<img src="/pwa-192x192.png" alt="" width="96" height="96" />
		<h1>Pas de connexion</h1>
		<p>Cette page n'a pas encore été consultée sur ce téléphone, elle n'est donc pas disponible hors ligne.</p>
		<div class="links">
			<button onclick="location.reload()">Réessayer</button>
			<a href="/">Voir la carte enregistrée</a>
		</div>
	</main>
</body>
</html>`;
	return new Response(html, {
		status: 503,
		headers: { 'Content-Type': 'text/html; charset=utf-8' }
	});
}
