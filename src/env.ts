import { defineEnvVars } from '@sveltejs/kit/env';

/** Environment variables of the app, checked when the server starts (see `.env.example`). */
export const variables = defineEnvVars({
	DATABASE_PATH: {
		description: 'Path of the SQLite database file (created if missing).',
		schema: (value) => value || 'data/montpellier-map.db'
	},
	UPLOAD_DIR: {
		description: 'Folder where uploaded photos are stored.',
		schema: (value) => value || 'data/uploads'
	}
});
