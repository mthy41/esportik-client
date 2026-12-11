<script lang="ts">
	import SiteHeader from '#lib/SiteHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let modalityNames = $derived(new Map(data.registrations.map(({ id, modality }) => [id, modality.name])));
	const statuses = { PENDING: 'Pendente', CONFIRMED: 'Confirmada', CANCELLED: 'Cancelada' };
	const ticketStatuses = { VALID: 'Válido', USED: 'Utilizado', CANCELLED: 'Cancelado' };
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

	{#if data.name}
		<section aria-labelledby="tickets-heading">
			<h2 id="tickets-heading">Ingressos</h2>
			{#if data.ticketsUnavailable}
				<p role="alert">Não foi possível carregar seus ingressos. Atualize a página para tentar novamente.</p>
			{:else if data.tickets.length === 0}
				<p>Nenhum ingresso disponível.</p>
			{:else}
				<ul class="tickets">
					{#each data.tickets as ticket (ticket.id)}
						<li>
							<div>
								<h3>{modalityNames.get(ticket.registrationId) ?? 'Ingresso'}</h3>
								<p>{ticketStatuses[ticket.status]}</p>
								<code>{ticket.ticketCode}</code>
							</div>
							<img src={'/minhas-inscricoes/qr/' + encodeURIComponent(ticket.ticketCode)} alt="QR code do ingresso" width="132" height="132" />
						</li>
					{/each}
				</ul>
			{/if}
		</section>
		<h2>Inscrições</h2>
	{/if}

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
	h2 { margin: 24px 0 12px; font-size: 1.3rem; }
	p { color: #4d596f; }
	.tickets {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 360px), 1fr));
		gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tickets li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 16px;
		border-radius: 8px;
		background: #102247;
		color: #fffdfa;
	}
	.tickets h3 { margin: 0; font-size: 1.1rem; }
	.tickets p { margin: 8px 0; color: inherit; }
	.tickets code { color: #f8c637; overflow-wrap: anywhere; }
	.tickets img { flex-shrink: 0; border-radius: 6px; background: white; }
	table { width: 100%; border-collapse: collapse; background: #fffdfa; }
	th, td { padding: 12px 16px; border-bottom: 1px solid #dedbd3; text-align: left; }
	thead { background: #ede8df; }
</style>
