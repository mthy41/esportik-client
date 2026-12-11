<script lang="ts">
	import SiteHeader from '#lib/SiteHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const statuses = { PENDING: 'Pendente', CONFIRMED: 'Confirmada', CANCELLED: 'Cancelada' };
	const date = new Intl.DateTimeFormat('pt-BR', {
		dateStyle: 'short',
		timeZone: 'America/Sao_Paulo'
	});
</script>

<svelte:head>
	<title>Minhas inscrições | Esportik</title>
</svelte:head>

<SiteHeader name={data.name} page="minhas-inscricoes" />

<main>
	<h1>Minhas inscrições</h1>

	{#if !data.name}
		<p>Entre para consultar suas inscrições.</p>
	{:else if data.unavailable}
		<p role="alert">Não foi possível carregar suas inscrições. Atualize a página para tentar novamente.</p>
	{:else if data.registrations.length === 0}
		<p>Você ainda não tem inscrições.</p>
	{:else}
		<table aria-label="Suas inscrições">
			<thead>
				<tr>
					<th scope="col">Modalidade</th>
					<th scope="col">Data da inscrição</th>
					<th scope="col">Situação</th>
				</tr>
			</thead>
			<tbody>
				{#each data.registrations as registration (registration.id)}
					<tr>
						<th scope="row">{registration.modality.name}</th>
						<td><time datetime={registration.registeredAt}>{date.format(new Date(registration.registeredAt))}</time></td>
						<td>{statuses[registration.status]}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
</main>

<style>
	main {
		width: min(1100px, calc(100% - 48px));
		margin-inline: auto;
		padding-block: 36px;
	}

	h1 { margin: 4px 0 18px; font-size: 2.3rem; text-transform: uppercase; }
	p { color: #4d596f; }
	table { width: 100%; border-collapse: collapse; background: #fffdfa; }
	th, td { padding: 12px 16px; border-bottom: 1px solid #dedbd3; text-align: left; }
	thead { background: #ede8df; }
</style>
