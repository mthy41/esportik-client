<script lang="ts">
	let { name, page, isAdmin = false }: {
		name: string | undefined;
		page: 'modalidades' | 'minhas-inscricoes' | 'validar-ingresso';
		isAdmin?: boolean;
	} = $props();
</script>

<header>
	<div class="container">
		<span><span class="logo" aria-hidden="true">E</span> Esportik</span>
		<nav aria-label="Navegação principal">
			{#if name}
				<a href="/" aria-current={page === 'modalidades' ? 'page' : undefined}>Modalidades</a>
				{#if isAdmin}
					<a href="/validar-ingresso" aria-current={page === 'validar-ingresso' ? 'page' : undefined}>Validar ingresso</a>
				{:else}
					<a href="/minhas-inscricoes" aria-current={page === 'minhas-inscricoes' ? 'page' : undefined}>Minhas inscrições</a>
				{/if}
				<span>{name}</span>
				<form method="POST" action="/sair"><button>Sair</button></form>
			{:else}
				{#if page === 'minhas-inscricoes'}<a href="/">Modalidades</a>{/if}
				<a href="/entrar" data-sveltekit-reload>Entrar</a>
				<a href="/cadastro">Criar conta</a>
			{/if}
		</nav>
	</div>
</header>

<style>
	header {
		border-bottom: 1px solid #dedbd3;
		padding: 16px 0;
		font-weight: 800;
		text-transform: uppercase;
	}

	.container {
		width: min(1100px, calc(100% - 48px));
		margin-inline: auto;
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

	button {
		padding: 4px 10px;
		border: 1px solid currentColor;
		border-radius: 6px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	a { color: inherit; font-size: 0.9rem; }
	a[aria-current='page'] {
		padding: 5px 8px;
		border-radius: 6px;
		background: #ede8df;
		text-decoration: none;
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
</style>
