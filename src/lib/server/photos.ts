import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import exifr from 'exifr';
import sharp, { type Metadata, type OutputInfo } from 'sharp';

/** The two versions stored for each photo. */
export const PHOTO_SIZES = {
	/** Thumbnails in lists and galleries. */
	thumb: 400,
	/** Full-screen viewer: sharp on a phone, light on mobile data. */
	full: 1600
} as const;

export type PhotoSize = keyof typeof PHOTO_SIZES;

export type ProcessedPhoto = {
	filename: string;
	/** Size of the "full" version. */
	width: number;
	height: number;
	takenAt: Date | null;
};

export class PhotoError extends Error {}

/** Where the photos live: `<UPLOAD_DIR>/photos/<filename>-<size>.webp`. */
export function photoPath(uploadDir: string, filename: string, size: PhotoSize): string {
	return join(uploadDir, 'photos', `${filename}-${size}.webp`);
}

/**
 * Shooting date written by the camera, as a "naive" date stored in UTC: EXIF dates have no
 * time zone, so 14:30 on the phone stays 14:30 wherever the server runs.
 */
export async function readTakenAt(image: Buffer): Promise<Date | null> {
	try {
		// reviveValues: false → the raw "2026:11:20 14:30:00" string, not a Date in the server's zone.
		const exif = (await exifr.parse(image, {
			pick: ['DateTimeOriginal', 'CreateDate'],
			reviveValues: false
		})) as { DateTimeOriginal?: unknown; CreateDate?: unknown } | undefined;
		const raw = exif?.DateTimeOriginal ?? exif?.CreateDate;
		const match =
			typeof raw === 'string' && /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(raw);
		if (!match) return null;
		const [year, month, day, hours, minutes, seconds] = match.slice(1).map(Number);
		const date = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
		return Number.isNaN(date.getTime()) || year < 1990 ? null : date;
	} catch {
		return null;
	}
}

/**
 * Saves an uploaded image as two WebP files:
 * - turned the right way up (phones store the rotation in EXIF instead of rotating the pixels);
 * - resized (never enlarged);
 * - without any metadata: no GPS position or phone model leaves with the photo.
 */
export async function processPhoto(image: Buffer, uploadDir: string): Promise<ProcessedPhoto> {
	let metadata: Metadata;
	try {
		metadata = await sharp(image).metadata();
	} catch {
		throw new PhotoError('Ce fichier n’est pas une image lisible (JPEG, PNG, WebP…).');
	}
	if (!metadata.width || !metadata.height) {
		throw new PhotoError('Ce fichier n’est pas une image lisible (JPEG, PNG, WebP…).');
	}

	const filename = randomUUID();
	await mkdir(join(uploadDir, 'photos'), { recursive: true });

	try {
		let full: OutputInfo | undefined;
		for (const size of Object.keys(PHOTO_SIZES) as PhotoSize[]) {
			const max = PHOTO_SIZES[size];
			// sharp drops all metadata unless asked to keep it (withMetadata): that's what we want.
			const { data, info } = await sharp(image, { failOn: 'error' })
				.rotate()
				.resize(max, max, { fit: 'inside', withoutEnlargement: true })
				.webp({ quality: size === 'thumb' ? 75 : 82 })
				.toBuffer({ resolveWithObject: true });
			await writeFile(photoPath(uploadDir, filename, size), data);
			if (size === 'full') full = info;
		}
		return {
			filename,
			width: full!.width,
			height: full!.height,
			takenAt: await readTakenAt(image)
		};
	} catch (error) {
		await deletePhotoFiles(uploadDir, [filename]);
		if (error instanceof PhotoError) throw error;
		throw new PhotoError('Impossible de traiter cette image.');
	}
}

/** Removes both versions of each photo; missing files are ignored. */
export async function deletePhotoFiles(uploadDir: string, filenames: string[]): Promise<void> {
	await Promise.all(
		filenames.flatMap((filename) =>
			(Object.keys(PHOTO_SIZES) as PhotoSize[]).map((size) =>
				rm(photoPath(uploadDir, filename, size), { force: true })
			)
		)
	);
}

/**
 * Processes the uploaded files one after the other (to keep memory low on the server).
 * All or nothing: if one fails, the files already written are deleted and the error says which.
 */
export async function processUploads(files: File[], uploadDir: string): Promise<ProcessedPhoto[]> {
	const done: ProcessedPhoto[] = [];
	for (const file of files) {
		try {
			done.push(await processPhoto(Buffer.from(await file.arrayBuffer()), uploadDir));
		} catch (error) {
			await deletePhotoFiles(
				uploadDir,
				done.map((photo) => photo.filename)
			);
			const reason =
				error instanceof PhotoError ? error.message : 'Impossible de traiter cette image.';
			throw new PhotoError(`« ${file.name} » : ${reason}`);
		}
	}
	return done;
}
