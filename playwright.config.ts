import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;

/**
 * End-to-end tests: the real production build (`node build`), a throwaway database,
 * a browser driven like a user. `npm run test:e2e` builds first.
 */
export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.test.ts',
	// The tests share one database: run them one after the other, in order.
	fullyParallel: false,
	workers: 1,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: BASE_URL,
		locale: 'fr-FR',
		timezoneId: 'Europe/Paris',
		trace: 'retain-on-failure'
	},
	projects: [
		{ name: 'setup', testMatch: 'auth.setup.ts' },
		{
			name: 'mobile',
			use: { ...devices['Pixel 7'], storageState: 'e2e/.auth/tom.json' },
			dependencies: ['setup']
		}
	],
	webServer: {
		command:
			'node --experimental-strip-types --no-warnings=ExperimentalWarning e2e/prepare-server.ts && node build',
		url: `${BASE_URL}/healthz`,
		reuseExistingServer: false,
		timeout: 60_000,
		env: {
			PORT: String(PORT),
			ORIGIN: BASE_URL,
			DATABASE_PATH: 'data/e2e/montpellier-map.db',
			UPLOAD_DIR: 'data/e2e/uploads',
			BODY_SIZE_LIMIT: '100M'
		}
	}
});
