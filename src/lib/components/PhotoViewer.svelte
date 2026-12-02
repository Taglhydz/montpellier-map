<script lang="ts">
	type Props = {
		photos: { id: number; width: number; height: number }[];
		/** Index of the photo shown, or null when closed. Bindable: the parent opens it. */
		index?: number | null;
	};

	let { photos, index = $bindable(null) }: Props = $props();

	let dialog: HTMLDialogElement;
	let photo = $derived(index === null ? null : photos[index]);

	// <dialog> + showModal(): the browser handles the overlay, Escape and keeping the focus inside.
	$effect(() => {
		if (index !== null && !dialog.open) dialog.showModal();
		if (index === null && dialog.open) dialog.close();
	});

	function go(step: number) {
		if (index === null) return;
		index = (index + step + photos.length) % photos.length;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowRight') go(1);
		if (event.key === 'ArrowLeft') go(-1);
	}

	// Swipe left / right on a phone.
	let startX: number | null = null;
	function onpointerdown(event: PointerEvent) {
		startX = event.clientX;
	}
	function onpointerup(event: PointerEvent) {
		if (startX === null) return;
		const dx = event.clientX - startX;
		startX = null;
		if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
	}
</script>

<dialog
	bind:this={dialog}
	aria-label="Photos"
	onclose={() => (index = null)}
	{onkeydown}
	{onpointerdown}
	{onpointerup}
>
	{#if photo && index !== null}
		<img
			src="/photos/{photo.id}/full"
			alt="Photo {index + 1} sur {photos.length}"
			width={photo.width}
			height={photo.height}
		/>
		<p class="counter" aria-hidden="true">{index + 1} / {photos.length}</p>
		{#if photos.length > 1}
			<button class="nav prev" onclick={() => go(-1)} aria-label="Photo précédente">‹</button>
			<button class="nav next" onclick={() => go(1)} aria-label="Photo suivante">›</button>
		{/if}
		<button class="close" onclick={() => (index = null)} aria-label="Fermer">✕</button>
	{/if}
</dialog>

<style>
	dialog {
		width: 100vw;
		height: 100dvh;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 0;
		border: none;
		background: black;
		touch-action: pan-y pinch-zoom;
	}

	dialog::backdrop {
		background: black;
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		user-select: none;
		-webkit-user-drag: none;
	}

	button {
		position: absolute;
		border: none;
		background: rgb(0 0 0 / 0.45);
		color: white;
		font-size: 1.75rem;
		line-height: 1;
		cursor: pointer;
	}

	.close {
		top: calc(0.75rem + env(safe-area-inset-top));
		right: 0.75rem;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 50%;
		font-size: 1.25rem;
	}

	.nav {
		top: 50%;
		width: 2.75rem;
		height: 4rem;
		transform: translateY(-50%);
		border-radius: 0.5rem;
	}

	.prev {
		left: 0.5rem;
	}

	.next {
		right: 0.5rem;
	}

	.counter {
		position: absolute;
		bottom: calc(1rem + env(safe-area-inset-bottom));
		left: 50%;
		margin: 0;
		transform: translateX(-50%);
		color: white;
		font-size: 0.9rem;
	}
</style>
