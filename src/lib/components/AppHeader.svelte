<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	type Props = {
		view: 'map' | 'list';
		user: { displayName: string } | null;
	};

	let { view, user }: Props = $props();

	// Switching between map and list keeps the filters (the query string of the URL).
	let search = $derived(page.url.search);
</script>

<header>
	<h1>Montpellier Map</h1>

	<nav aria-label="Affichage">
		<a href="{resolve('/')}{search}" aria-current={view === 'map' ? 'page' : undefined}>Carte</a>
		<a href="{resolve('/places')}{search}" aria-current={view === 'list' ? 'page' : undefined}>
			Liste
		</a>
	</nav>

	{#if user}
		<form method="POST" action={resolve('/logout')}>
			<button title="Se déconnecter ({user.displayName})" aria-label="Se déconnecter">
				<!-- "Logout" icon: an arrow leaving a door. -->
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5" />
					<path d="M15 16l4-4-4-4M19 12H9" />
				</svg>
			</button>
		</form>
	{/if}
</header>

<style>
	header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: calc(0.5rem + env(safe-area-inset-top)) 1rem 0.5rem;
		background: var(--color-primary);
		color: white;
	}

	h1 {
		flex: 1;
		margin: 0;
		font-size: 1.1rem;
	}

	nav {
		display: flex;
		padding: 0.15rem;
		border-radius: 999px;
		/* Darker than the header (not lighter): white text keeps a contrast above 4.5:1. */
		background: rgb(0 0 0 / 0.22);
	}

	nav a {
		padding: 0.3rem 0.8rem;
		border-radius: 999px;
		color: white;
		font-size: 0.9rem;
		text-decoration: none;
	}

	nav a[aria-current='page'] {
		background: white;
		color: var(--color-primary);
		font-weight: 600;
	}

	button {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: 1px solid rgb(255 255 255 / 0.6);
		border-radius: 50%;
		background: none;
		color: white;
		font: inherit;
		cursor: pointer;
	}

	svg {
		width: 1.1rem;
		height: 1.1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
