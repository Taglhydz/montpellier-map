<script lang="ts">
	import type { ResolvedPathname } from '$app/types';

	type Props = {
		title: string;
		/** Where the back arrow leads. */
		backHref: ResolvedPathname;
		backLabel: string;
	};

	let { title, backHref, backLabel }: Props = $props();
</script>

<header>
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- already resolved by the parent (typed ResolvedPathname) -->
	<a href={backHref}><span aria-hidden="true">←</span> {backLabel}</a>
	<h1>{title}</h1>
</header>

<style>
	header {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: calc(0.75rem + env(safe-area-inset-top)) 1rem 0.75rem;
		background: var(--color-primary);
		color: white;
	}

	a {
		color: white;
		text-decoration: none;
		font-size: 0.9rem;
		opacity: 0.9;
	}

	h1 {
		margin: 0;
		font-size: 1.3rem;
	}
</style>
