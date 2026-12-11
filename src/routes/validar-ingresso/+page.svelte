<script lang="ts">
	import { enhance } from '$app/forms';
	import SiteHeader from '#lib/SiteHeader.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);
	const date = new Intl.DateTimeFormat('pt-BR', {
		dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo'
	});
</script>

<svelte:head>
	<title>Validar ingresso | Esportik</title>
</svelte:head>

<SiteHeader name={data.name} isAdmin page="validar-ingresso" />

<main>
	<h1>Validar ingresso</h1>
	<p>A validação registra a entrada e marca o ingresso como utilizado.</p>
	<form method="POST" use:enhance={({ cancel }) => {
		if (submitting) {
			cancel();
			return;
		}
		submitting = true;
		return async ({ update }) => {
			try {
				await update();
			} finally {
				submitting = false;
			}
		};
	}}>
		<label for="ticket-code">Código do ingresso</label>
		<div class="entry-form">
			<input id="ticket-code" name="code" value={form?.code ?? ''} required autocomplete="off" spellcheck="false" />
			<button disabled={submitting}>{submitting ? 'Validando…' : 'Validar'}</button>
		</div>
	</form>
	{#if form?.message}<p role={form.validated ? 'status' : 'alert'}>{form.message}</p>{/if}

	<section aria-labelledby="recent-heading">
		<h2 id="recent-heading">Últimas entradas</h2>
		{#if data.entries.length === 0}
			<p>Nenhuma entrada registrada nesta sessão.</p>
		{:else}
			<ul>
				{#each data.entries as entry (entry.ticketCode)}
					<li>
						<code>{entry.ticketCode}</code>
						{#if entry.validatedAt}
							<time datetime={entry.validatedAt}>{date.format(new Date(entry.validatedAt))}</time>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</main>

<style>
	main { width: min(760px, calc(100% - 48px)); margin-inline: auto; padding-block: 48px; }
	h1 { margin: 0 0 8px; font-size: 2.3rem; text-transform: uppercase; }
	p { color: #4d596f; }
	form { margin-top: 24px; }
	label { display: block; margin-bottom: 6px; font-size: 0.9rem; }
	.entry-form { display: flex; gap: 8px; }
	input { flex: 1; min-width: 0; padding: 8px 12px; border: 1px solid #a4a8b0; border-radius: 6px; font: inherit; }
	button { padding: 8px 16px; border: 0; border-radius: 6px; background: #102247; color: white; font: inherit; cursor: pointer; }
	button:disabled { opacity: 0.65; cursor: default; }
	section { margin-top: 36px; }
	h2 { font-size: 1.3rem; }
	ul { margin: 0; padding: 0; list-style: none; }
	li { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #dedbd3; }
	code { overflow-wrap: anywhere; }
</style>
