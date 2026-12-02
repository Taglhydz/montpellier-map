<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let submitting = $state(false);
	let passwordInput: HTMLInputElement;
</script>

<svelte:head>
	<title>Connexion · Montpellier Map</title>
</svelte:head>

<main>
	<h1>Montpellier Map</h1>

	<form
		method="POST"
		use:enhance={() => {
			submitting = true;
			return async ({ update, result }) => {
				await update();
				submitting = false;
				// After a failure, the password is cleared and focused, ready to be typed again.
				if (result.type === 'failure') {
					passwordInput.value = '';
					passwordInput.focus();
				}
			};
		}}
	>
		<label>
			Identifiant
			<input
				name="username"
				autocomplete="username"
				autocapitalize="none"
				spellcheck="false"
				required
				value={form?.username ?? ''}
			/>
		</label>

		<label>
			Mot de passe
			<input
				name="password"
				type="password"
				autocomplete="current-password"
				required
				bind:this={passwordInput}
			/>
		</label>

		{#if form?.message}
			<p class="error" role="alert">{form.message}</p>
		{/if}

		<button disabled={submitting}>{submitting ? 'Connexion…' : 'Se connecter'}</button>
	</form>
</main>

<style>
	main {
		max-width: 22rem;
		margin: 0 auto;
		padding: 4rem 1rem;
		font-family: system-ui, sans-serif;
	}

	h1 {
		text-align: center;
	}

	form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	input,
	button {
		font: inherit;
		padding: 0.6rem 0.75rem;
		border-radius: 0.5rem;
	}

	input {
		border: 1px solid #999;
	}

	button {
		border: none;
		background: #1f6f8b;
		color: white;
		cursor: pointer;
	}

	button:disabled {
		opacity: 0.6;
	}

	.error {
		margin: 0;
		color: #b00020;
	}
</style>
