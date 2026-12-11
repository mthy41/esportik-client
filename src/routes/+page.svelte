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
	const statusLabels = {
		open: 'Inscrições abertas',
		upcoming: 'Inscrições em breve',
		full: 'Vagas esgotadas',
		closed: 'Inscrições encerradas'
	};

	let { data, form }: PageProps = $props();
	let search = $state('');
	let filter = $state<(typeof filters)[number]['value']>('all');
	let submitting = $state<string>();
	let createDialog = $state<HTMLDialogElement>();
	let creating = $state(false);
	let creation = $derived(form?.creation);
	$effect(() => {
		if (creation && createDialog && !createDialog.open) createDialog.showModal();
	});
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

	function enrollmentStatus(modality: Modality, loadedAt: number): keyof typeof statusLabels {
		if (loadedAt < Date.parse(modality.registrationStartDate)) return 'upcoming';
		if (loadedAt > Date.parse(modality.registrationEndDate)) return 'closed';
		if (modality.availableNumSpots <= 0) return 'full';
		return 'open';
	}
</script>

<svelte:head>
	<title>Modalidades | Esportik</title>
</svelte:head>

<SiteHeader name={data.name} isAdmin={data.isAdmin} page="modalidades" />

<main class="container">
	<p class="event">Semana Acadêmica de Educação Física</p>
	<h1>Modalidades</h1>
	<div class="intro">
		<p>Confira as vagas e o período de inscrição de cada modalidade.</p>
		{#if data.isAdmin}
			<button type="button" onclick={() => createDialog?.showModal()}>+ Nova modalidade</button>
		{/if}
	</div>

	{#if data.isAdmin}
		<dialog bind:this={createDialog} aria-labelledby="create-title" oncancel={(event) => {
			if (creating) event.preventDefault();
		}}>
			<h2 id="create-title">Nova modalidade</h2>
			<p>Preencha os campos obrigatórios marcados com *.</p>
			{#if creation?.message}<p role="alert">{creation.message}</p>{/if}
			<form class="create-form" method="POST" action="?/create" use:enhance={({ cancel, formElement }) => {
				if (creating) {
					cancel();
					return;
				}
				creating = true;
				return async ({ result, update }) => {
					try {
						if (result.type === 'redirect') {
							createDialog?.close();
							formElement.reset();
							search = '';
							filter = 'all';
						}
						await update();
					} finally {
						creating = false;
					}
				};
			}}>
				<label>Nome *
					<input name="name" required minlength="5" maxlength="50" placeholder="Ex.: Futsal masculino" value={creation?.values?.name ?? ''} />
				</label>
				<div class="form-row">
					<label>Quantidade de vagas *
						<input name="numSpots" type="number" required min="1" max="2147483647" step="1" value={creation?.values?.numSpots ?? ''} />
					</label>
					<label>Taxa de inscrição (R$) *
						<input name="registrationValue" type="number" required min="0" step="any" value={creation?.values?.registrationValue ?? ''} />
					</label>
				</div>
				<div class="form-row">
					<label>Início das inscrições *
						<input name="registrationStartDate" type="datetime-local" required value={creation?.values?.registrationStartDate ?? ''} />
					</label>
					<label>Fim das inscrições *
						<input name="registrationEndDate" type="datetime-local" required value={creation?.values?.registrationEndDate ?? ''} />
					</label>
				</div>
				<label>Descrição
					<textarea name="description" rows="3" maxlength="255" value={creation?.values?.description ?? ''}></textarea>
				</label>
				<div class="dialog-actions">
					<button type="button" class="cancel" disabled={creating} onclick={() => createDialog?.close()}>Cancelar</button>
					<button disabled={creating}>{creating ? 'Criando…' : 'Criar modalidade'}</button>
				</div>
			</form>
		</dialog>
	{:else if creation?.message}
		<p role="alert">{creation.message}</p>
	{/if}
	{#if data.isAdmin && data.modalityCreated}
		<p role="status">Modalidade criada com sucesso.</p>
	{/if}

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
							<div class="card-heading">
								<h2>{modality.name}</h2>
								{#if data.isAdmin}
									<span class="status-badge" class:open={status === 'open'}>{statusLabels[status]}</span>
								{/if}
							</div>
							<p><strong>{modality.availableNumSpots}</strong> de {modality.numSpots} vagas disponíveis</p>
							<div class="details">
								<span>Inscrições: {date.format(new Date(modality.registrationStartDate))} a
									{date.format(new Date(modality.registrationEndDate))}</span>
								<strong>{currency.format(modality.registrationValue)}</strong>
							</div>
							{#if data.isAdmin}
								<div class="admin-actions">
									<button type="button" disabled aria-label={'Editar ' + modality.name}>Editar</button>
									<button type="button" disabled aria-label={'Excluir ' + modality.name}>Excluir</button>
								</div>
							{:else if data.name && data.registeredModalityIds !== null}
								{#if registeredModalities.has(modality.id)}
									<a class="enrollment-status" href="/minhas-inscricoes">Já inscrito</a>
								{:else if status !== 'open'}
									<p class="enrollment-status">{statusLabels[status]}</p>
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
	.intro { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin: 0 0 24px; color: #4d596f; }
	.intro p { margin: 0; }
	dialog {
		width: min(560px, calc(100% - 64px));
		padding: 24px;
		border: 1px solid #dedbd3;
		border-radius: 8px;
		background: #fffdfa;
		color: #102247;
	}
	dialog::backdrop { background: #10224766; }
	dialog h2 { font-size: 1.5rem; text-transform: uppercase; }
	.create-form { display: grid; gap: 12px; }
	.create-form label { margin: 0; }
	.create-form input, .create-form textarea {
		box-sizing: border-box;
		display: block;
		width: 100%;
		margin-top: 4px;
		padding: 8px;
		border: 1px solid #a4a8b0;
		border-radius: 6px;
		font: inherit;
	}
	.form-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
	.dialog-actions { display: flex; justify-content: flex-end; gap: 8px; }
	.cancel { background: transparent; color: #102247; }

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
	.card-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
	.status-badge {
		padding: 4px 8px;
		border-radius: 6px;
		background: #ede8df;
		color: #4d596f;
		font-size: 0.8rem;
	}
	.status-badge.open { background: #d9eadf; color: #175c37; }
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
	.admin-actions { display: flex; gap: 8px; margin-top: 12px; }
	.admin-actions button { border: 1px solid #dedbd3; background: #f7f5f0; color: #102247; }
	.admin-actions button:first-child { flex: 1; }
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
