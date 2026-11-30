import { DATABASE_PATH } from '$app/env/private';
import { createDb } from './client.ts';

/** Shared database connection of the app. */
export const db = createDb(DATABASE_PATH);
