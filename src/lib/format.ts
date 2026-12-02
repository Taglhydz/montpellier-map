/** Display helpers, shared by the server and the browser (same output on both sides). */

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'UTC'
});

/**
 * "2026-12-02" → "2 décembre 2026". The date is read and printed in UTC, so the day never
 * shifts with the time zone of the server or the phone.
 */
export function formatDay(isoDate: string): string {
	return dateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

/** A Date (e.g. a creation time) → "2 décembre 2026", in the French time zone. */
export function formatDate(date: Date): string {
	return new Intl.DateTimeFormat('fr-FR', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'Europe/Paris'
	}).format(date);
}

/** Rating stored as 1–10 half-stars → "★★★★½" (4.5 stars). */
export function formatStars(rating: number): string {
	const full = Math.floor(rating / 2);
	return '★'.repeat(full) + (rating % 2 ? '½' : '');
}

/** Rating stored as 1–10 half-stars → "4,5 sur 5", for screen readers. */
export function describeRating(rating: number): string {
	return `${(rating / 2).toLocaleString('fr-FR')} sur 5`;
}
