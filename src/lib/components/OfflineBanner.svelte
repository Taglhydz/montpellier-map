<script lang="ts">
	import { onMount } from 'svelte';

	// Assume online during server rendering; the browser tells the truth once mounted.
	let online = $state(true);

	onMount(() => {
		online = navigator.onLine;
		const update = () => (online = navigator.onLine);
		window.addEventListener('online', update);
		window.addEventListener('offline', update);
		return () => {
			window.removeEventListener('online', update);
			window.removeEventListener('offline', update);
		};
	});
</script>

{#if !online}
	<p class="banner" role="status">
		Hors ligne : tu vois les données enregistrées sur ce téléphone. Les ajouts et modifications
		attendront le retour du réseau.
	</p>
{/if}

<style>
	.banner {
		position: fixed;
		inset: auto 0 0;
		z-index: 2000;
		margin: 0;
		padding: 0.6rem 1rem calc(0.6rem + env(safe-area-inset-bottom));
		background: #3a3a3a;
		color: white;
		font-size: 0.85rem;
		text-align: center;
	}
</style>
