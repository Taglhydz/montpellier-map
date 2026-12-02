/**
 * Service worker: what makes the app installable and lets it open without network.
 *
 * Strategy (kept simple on purpose, the full offline mode is in phase 8):
 * - the app code (JS, CSS) and the static files (icons…) are cached at install time;
 * - pages always come from the network, because they contain private, changing data.
 *   Without network, a small "offline" page is shown instead of the browser error.
 */
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self as sw } from '$app/service-worker';

/** One cache per deployed version: a new deployment replaces the old cache. */
const CACHE = `cache-${version}`;
/** Absolute paths (/_app/…, /icon.svg…): the manifest gives them relative to the app root. */
const ASSETS = [...immutable, ...assets].map(
	(file) => new URL(file.path, sw.location.href).pathname
);

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(ASSETS))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
			)
			.then(() => sw.clients.claim())
	);
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== sw.location.origin) return;

	// App code and static files: from the cache, they never change within a version.
	if (ASSETS.includes(url.pathname)) {
		event.respondWith(caches.match(url.pathname).then((cached) => cached ?? fetch(request)));
		return;
	}

	// Pages: always from the network; offline message if there is none.
	if (request.mode === 'navigate') {
		event.respondWith(fetch(request).catch(() => offlinePage()));
	}
});

function offlinePage(): Response {
	const html = `<!doctype html>
<html lang="fr">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>Hors ligne · Montpellier Map</title>
	<style>
		body { font-family: system-ui, sans-serif; display: grid; place-items: center;
			min-height: 100vh; margin: 0; padding: 1rem; text-align: center; color: #1f6f8b; }
	</style>
</head>
<body>
	<main>
		<img src="/pwa-192x192.png" alt="" width="96" height="96" />
		<h1>Pas de connexion</h1>
		<p>Montpellier Map a besoin d'Internet pour charger tes lieux.</p>
		<button onclick="location.reload()">Réessayer</button>
	</main>
</body>
</html>`;
	return new Response(html, {
		status: 503,
		headers: { 'Content-Type': 'text/html; charset=utf-8' }
	});
}
