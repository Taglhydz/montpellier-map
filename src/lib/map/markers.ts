import type { MapPlace } from './types.ts';

const FALLBACK_COLOR = '#607d8b';
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const HTML_ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
};

/** Makes text safe to put inside HTML (Leaflet marker icons are raw HTML strings). */
export function escapeHtml(text: string): string {
	return text.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/** Only a plain #rrggbb color can go into the style attribute, nothing else. */
export function safeColor(color: string): string {
	return HEX_COLOR.test(color) ? color : FALLBACK_COLOR;
}

export function isVisited(place: Pick<MapPlace, 'visitCount'>): boolean {
	return place.visitCount > 0;
}

/**
 * HTML of a marker: a pin in the category color with its emoji.
 * Visited places are filled with the color, places to visit are only outlined.
 */
export function markerHtml(place: MapPlace): string {
	const status = isVisited(place) ? 'visited' : 'to-visit';
	return (
		`<span class="pin" data-status="${status}" style="--pin-color: ${safeColor(place.category.color)}">` +
		`<span class="pin-icon">${escapeHtml(place.category.icon)}</span>` +
		`</span>`
	);
}
