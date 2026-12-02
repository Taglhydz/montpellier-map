import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
	deletePhotoFiles,
	PhotoError,
	photoPath,
	processPhoto,
	processUploads,
	readTakenAt
} from './photos.ts';

let uploadDir: string;

/** Reads the file into memory first: sharp keeps files it opens by path locked on Windows. */
async function metadataOf(path: string) {
	return sharp(await readFile(path)).metadata();
}

beforeEach(async () => {
	uploadDir = await mkdtemp(join(tmpdir(), 'montpellier-map-photos-'));
});

afterEach(async () => {
	await rm(uploadDir, { recursive: true, force: true });
});

/** A JPEG like a phone makes: big, with a shooting date and a GPS position in its EXIF. */
function phonePhoto(width = 4000, height = 3000) {
	return sharp({ create: { width, height, channels: 3, background: '#4fa3c0' } })
		.jpeg()
		.withExif({
			IFD0: { Make: 'TestPhone' },
			IFD2: { DateTimeOriginal: '2026:11:20 14:30:00' },
			IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '43/1 36/1 30/1' }
		})
		.toBuffer();
}

describe('processPhoto', () => {
	it('writes a 1600 px and a 400 px WebP version', async () => {
		const photo = await processPhoto(await phonePhoto(), uploadDir);

		expect(photo).toMatchObject({ width: 1600, height: 1200 });
		const full = await metadataOf(photoPath(uploadDir, photo.filename, 'full'));
		const thumb = await metadataOf(photoPath(uploadDir, photo.filename, 'thumb'));
		expect([full.format, full.width, full.height]).toEqual(['webp', 1600, 1200]);
		expect([thumb.format, thumb.width, thumb.height]).toEqual(['webp', 400, 300]);
	});

	it('removes all metadata, including the GPS position', async () => {
		const photo = await processPhoto(await phonePhoto(), uploadDir);

		const full = await metadataOf(photoPath(uploadDir, photo.filename, 'full'));
		expect(full.exif).toBeUndefined();
	});

	it('keeps the shooting date, without time zone shift', async () => {
		const photo = await processPhoto(await phonePhoto(), uploadDir);
		expect(photo.takenAt?.toISOString()).toBe('2026-11-20T14:30:00.000Z');
	});

	it('turns the photo the right way up', async () => {
		// Orientation 6: the phone was held upright, pixels are stored sideways.
		const sideways = await sharp({
			create: { width: 400, height: 200, channels: 3, background: '#fff' }
		})
			.jpeg()
			.withMetadata({ orientation: 6 })
			.toBuffer();

		const photo = await processPhoto(sideways, uploadDir);
		expect([photo.width, photo.height]).toEqual([200, 400]);
	});

	it('never enlarges a small image', async () => {
		const small = await sharp({
			create: { width: 300, height: 200, channels: 3, background: '#000' }
		})
			.png()
			.toBuffer();

		expect(await processPhoto(small, uploadDir)).toMatchObject({
			width: 300,
			height: 200,
			takenAt: null
		});
	});

	it('refuses a file that is not an image', async () => {
		await expect(processPhoto(Buffer.from('not an image'), uploadDir)).rejects.toBeInstanceOf(
			PhotoError
		);
	});
});

describe('readTakenAt', () => {
	it('returns null without EXIF', async () => {
		expect(await readTakenAt(Buffer.from('nothing'))).toBeNull();
	});
});

describe('deletePhotoFiles', () => {
	it('deletes both versions and ignores missing files', async () => {
		const photo = await processPhoto(await phonePhoto(800, 600), uploadDir);

		await deletePhotoFiles(uploadDir, [photo.filename, 'does-not-exist']);

		expect(existsSync(photoPath(uploadDir, photo.filename, 'full'))).toBe(false);
		expect(existsSync(photoPath(uploadDir, photo.filename, 'thumb'))).toBe(false);
	});
});

describe('processUploads', () => {
	it('processes every file', async () => {
		const files = [
			new File([new Uint8Array(await phonePhoto(800, 600))], 'a.jpg', { type: 'image/jpeg' }),
			new File([new Uint8Array(await phonePhoto(600, 800))], 'b.jpg', { type: 'image/jpeg' })
		];

		const photos = await processUploads(files, uploadDir);

		expect(photos.map((p) => [p.width, p.height])).toEqual([
			[800, 600],
			[600, 800]
		]);
	});

	it('is all or nothing: a bad file cancels the whole upload', async () => {
		const good = new File([new Uint8Array(await phonePhoto(800, 600))], 'good.jpg', {
			type: 'image/jpeg'
		});
		const bad = new File(['oops'], 'bad.jpg', { type: 'image/jpeg' });

		await expect(processUploads([good, bad], uploadDir)).rejects.toThrow(/« bad\.jpg »/);
		expect(await readdir(join(uploadDir, 'photos'))).toEqual([]);
	});
});
