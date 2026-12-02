import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Generates the PNG icons of the PWA from static/icon.svg: `npm run icons`.
export default defineConfig({
	preset: {
		...minimal2023Preset,
		// The drawing already keeps its content in the maskable "safe zone": no extra white margin.
		maskable: { ...minimal2023Preset.maskable, padding: 0 },
		apple: { ...minimal2023Preset.apple, padding: 0 }
	},
	images: ['static/icon.svg']
});
