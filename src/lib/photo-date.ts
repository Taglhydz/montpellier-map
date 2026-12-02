/** Reading the shooting date of photos in the browser, to pre-fill the date of a visit. */

/** "2026:11:20 14:30:00" (EXIF format, no time zone) → "2026-11-20". */
export function exifDay(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	const match = /^(\d{4}):(\d{2}):(\d{2})/.exec(raw);
	if (!match || match[1] < '1990') return null;
	return `${match[1]}-${match[2]}-${match[3]}`;
}

/** Earliest shooting day among the photos, or null if none has one. */
export async function earliestPhotoDay(files: File[]): Promise<string | null> {
	if (files.length === 0) return null;
	// Loaded only when photos are chosen: the library stays out of the main bundle.
	const { default: exifr } = await import('exifr');

	const days = await Promise.all(
		files.map(async (file) => {
			try {
				const exif = (await exifr.parse(file, {
					pick: ['DateTimeOriginal', 'CreateDate'],
					reviveValues: false
				})) as { DateTimeOriginal?: unknown; CreateDate?: unknown } | undefined;
				return exifDay(exif?.DateTimeOriginal ?? exif?.CreateDate);
			} catch {
				return null;
			}
		})
	);
	return days.filter((day) => day !== null).sort()[0] ?? null;
}
