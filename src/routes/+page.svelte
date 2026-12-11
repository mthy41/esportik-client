<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let search = $state('');
	let modalities = $derived(
		data.modalities.filter(({ name }) => normalize(name).includes(normalize(search.trim())))
	);

	const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
	const date = new Intl.DateTimeFormat('pt-BR', {
		dateStyle: 'short',
		timeZone: 'America/Sao_Paulo'
	});

	function normalize(value: string) {
		return value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
	}
</script>

<svelte:head>
	<title>Modalidades | Esportik</title>
</svelte:head>

<header>
	<div class="container">
		<span><span class="logo" aria-hidden="true">E</span> Esportik</span>
		<nav aria-label="Conta">
			{#if data.name}
				<span>{data.name}</span>
				<form method="POST" action="/sair"><button>Sair</button></form>
			{:else}
				<a href="/entrar" data-sveltekit-reload>Entrar</a>
				<a href="/cadastro">Criar conta</a>
			{/if}
		</nav>
	</div>
</header>

<main class="container">
	<p class="event">Semana Acadêmica de Educação Física</p>
	<h1>Modalidades</h1>
	<p class="intro">Confira as vagas e o período de inscrição de cada modalidade.</p>

	{#if data.loginFailed}
		<p role="alert">Não foi possível entrar. Tente novamente.</p>
	{/if}

	{#if data.unavailable}
		<p>Não foi possível carregar as modalidades. Atualize a página para tentar novamente.</p>
	{:else if data.modalities.length === 0}
		<p>Nenhuma modalidade cadastrada.</p>
	{:else}
		<label for="search">Buscar por nome</label>
		<input id="search" type="search" bind:value={search} placeholder="Ex.: Vôlei" />

		<div aria-live="polite">
			{#if modalities.length === 0}
				<p>Nenhuma modalidade encontrada.</p>
			{:else}
				<ul>
					{#each modalities as modality (modality.id)}
						<li>
							<h2>{modality.name}</h2>
							<p><strong>{modality.availableNumSpots}</strong> de {modality.numSpots} vagas disponíveis</p>
							<div class="details">
								<span>Inscrições: {date.format(new Date(modality.registrationStartDate))} a
									{date.format(new Date(modality.registrationEndDate))}</span>
								<strong>{currency.format(modality.registrationValue)}</strong>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</main>

<style>
	:global(body) {
		margin: 0;
		background: #f7f5f0;
		color: #102247;
		font-family: system-ui, sans-serif;
	}

	.container {
		width: min(1100px, calc(100% - 48px));
		margin-inline: auto;
	}

	header {
		border-bottom: 1px solid #dedbd3;
		padding: 16px 0;
		font-weight: 800;
		text-transform: uppercase;
	}

	header .container {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	nav {
		display: flex;
		align-items: center;
		gap: 16px;
		text-transform: none;
	}

	nav button {
		padding: 4px 10px;
		border: 1px solid currentColor;
		border-radius: 6px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	header a {
		color: inherit;
		font-size: 0.9rem;
		text-transform: none;
	}

	.logo {
		display: inline-grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 6px;
		background: #102247;
		color: white;
	}

	main { padding-block: 36px; }
	.event { margin: 0; font-size: 0.8rem; font-weight: 700; text-transform: uppercase; }
	h1 { margin: 4px 0; font-size: 2.3rem; text-transform: uppercase; }
	.intro { margin: 0 0 24px; color: #4d596f; }

	label { display: block; margin-bottom: 6px; font-size: 0.9rem; }
	input {
		box-sizing: border-box;
		width: min(100%, 300px);
		padding: 9px 12px;
		border: 1px solid #a4a8b0;
		border-radius: 6px;
		font: inherit;
	}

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
</style>
