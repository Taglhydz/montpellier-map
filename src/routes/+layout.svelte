<script lang="ts">
	import '../app.css';
	import OfflineBanner from '#lib/components/OfflineBanner.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

{@render children()}

<OfflineBanner />
