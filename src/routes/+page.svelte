<script lang="ts">
	import { enhance } from '$app/forms';
	import SiteHeader from '#lib/SiteHeader.svelte';
	import type { Modality } from '#lib/server/modalities.js';
	import type { PageProps } from './$types';

	const filters = [
		{ value: 'all', label: 'Todas' },
		{ value: 'open', label: 'Abertas' },
		{ value: 'upcoming', label: 'Em breve' },
		{ value: 'full', label: 'Esgotadas' },
		{ value: 'closed', label: 'Encerradas' }
	] as const;
	const unavailableLabels = {
		upcoming: 'Inscrições em breve',
		full: 'Vagas esgotadas',
		closed: 'Inscrições encerradas'
	};

	let { data, form }: PageProps = $props();
	let search = $state('');
	let filter = $state<(typeof filters)[number]['value']>('all');
	let submitting = $state<string>();
	let registeredModalities = $derived(new Set(data.registeredModalityIds ?? []));
	let modalities = $derived.by(() => {
		const query = normalize(search.trim());
		return data.modalities
			.map((modality) => ({ modality, status: enrollmentStatus(modality, data.loadedAt) }))
			.filter(({ modality, status }) =>
				(filter === 'all' || status === filter) && normalize(modality.name).includes(query)
			);
	});

	const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
	const date = new Intl.DateTimeFormat('pt-BR', {
		dateStyle: 'short',
		timeZone: 'America/Sao_Paulo'
	});

	function normalize(value: string) {
		return value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
	}

	function enrollmentStatus(modality: Modality, loadedAt: number): keyof typeof unavailableLabels | 'open' {
		if (loadedAt < Date.parse(modality.registrationStartDate)) return 'upcoming';
		if (loadedAt > Date.parse(modality.registrationEndDate)) return 'closed';
		if (modality.availableNumSpots <= 0) return 'full';
		return 'open';
	}
</script>

<svelte:head>
	<title>Modalidades | Esportik</title>
</svelte:head>

<SiteHeader name={data.name} page="modalidades" />

<main class="container">
	<p class="event">Semana Acadêmica de Educação Física</p>
	<h1>Modalidades</h1>
	<p class="intro">Confira as vagas e o período de inscrição de cada modalidade.</p>

	{#if data.loginFailed}
		<p role="alert">Não foi possível entrar. Tente novamente.</p>
	{/if}
	{#if form?.message}
		<p role="alert">{form.message}</p>
	{/if}

	{#if data.unavailable}
		<p>Não foi possível carregar as modalidades. Atualize a página para tentar novamente.</p>
	{:else if data.modalities.length === 0}
		<p>Nenhuma modalidade cadastrada.</p>
	{:else}
		{#if data.name && data.registeredModalityIds === null}
			<p role="alert">Não foi possível verificar suas inscrições. Atualize a página para tentar novamente.</p>
		{/if}
		<div class="search-controls">
			<div class="search-field">
				<label for="search">Buscar por nome</label>
				<input id="search" type="search" bind:value={search} placeholder="Ex.: Vôlei" />
			</div>
			<div class="filters" role="group" aria-label="Situação das inscrições">
				{#each filters as option (option.value)}
					<button type="button" aria-pressed={filter === option.value} onclick={() => (filter = option.value)}>
						{option.label}
					</button>
				{/each}
			</div>
		</div>

		<div aria-live="polite">
			{#if modalities.length === 0}
				<p>Nenhuma modalidade encontrada.</p>
			{:else}
				<ul>
					{#each modalities as { modality, status } (modality.id)}
						<li>
							<h2>{modality.name}</h2>
							<p><strong>{modality.availableNumSpots}</strong> de {modality.numSpots} vagas disponíveis</p>
							<div class="details">
								<span>Inscrições: {date.format(new Date(modality.registrationStartDate))} a
									{date.format(new Date(modality.registrationEndDate))}</span>
								<strong>{currency.format(modality.registrationValue)}</strong>
							</div>
							{#if data.name && data.registeredModalityIds !== null}
								{#if registeredModalities.has(modality.id)}
									<a class="enrollment-status" href="/minhas-inscricoes">Já inscrito</a>
								{:else if status !== 'open'}
									<p class="enrollment-status">{unavailableLabels[status]}</p>
								{:else}
									<form method="POST" action="?/enroll" use:enhance={({ cancel }) => {
										if (submitting) {
											cancel();
											return;
										}
										submitting = modality.id;
										return async ({ update }) => {
											try {
												await update();
											} finally {
												submitting = undefined;
											}
										};
									}}>
										<input type="hidden" name="modalityId" value={modality.id} />
										<button disabled={submitting !== undefined}>
											{submitting === modality.id ? 'Enviando…' : 'Inscrever-se'}
										</button>
									</form>
								{/if}
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</main>

<style>
	.container {
		width: min(1100px, calc(100% - 48px));
		margin-inline: auto;
	}

	main { padding-block: 36px; }
	.event { margin: 0; font-size: 0.8rem; font-weight: 700; text-transform: uppercase; }
	h1 { margin: 4px 0; font-size: 2.3rem; text-transform: uppercase; }
	.intro { margin: 0 0 24px; color: #4d596f; }

	.search-controls { display: flex; align-items: flex-end; gap: 8px 14px; flex-wrap: wrap; }
	.search-field { width: min(100%, 300px); }
	label { display: block; margin-bottom: 6px; font-size: 0.9rem; }
	input[type='search'] {
		box-sizing: border-box;
		width: 100%;
		padding: 9px 12px;
		border: 1px solid #a4a8b0;
		border-radius: 6px;
		font: inherit;
	}
	.filters { display: flex; flex-wrap: wrap; gap: 6px; }
	.filters button {
		border: 1px solid #dedbd3;
		border-radius: 999px;
		background: transparent;
		color: inherit;
	}
	.filters button[aria-pressed='true'] { background: #102247; border-color: #102247; color: white; }

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
		gap: 14px;
		list-style: none;
		padding: 0;
	}

	li {
		padding: 16px;
		border: 1px solid #dedbd3;
		border-radius: 8px;
		background: #fffdfa;
	}

	h2 { margin: 0; font-size: 1.15rem; }
	.details {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 6px 12px;
		padding-top: 10px;
		border-top: 1px solid #dedbd3;
		font-size: 0.85rem;
	}

	form, .enrollment-status { margin: 12px 0 0; }
	.enrollment-status { display: block; color: #4d596f; font-size: 0.9rem; }
	button {
		padding: 7px 12px;
		border: 0;
		border-radius: 6px;
		background: #102247;
		color: white;
		font: inherit;
		cursor: pointer;
	}
	button:disabled { opacity: 0.65; cursor: default; }
</style>
