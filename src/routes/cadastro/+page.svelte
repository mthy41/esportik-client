<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let submitting = $state(false);
</script>

<svelte:head>
	<title>Criar conta | Esportik</title>
</svelte:head>

<main>
	<aside>
		<a href="/" class="brand"><span aria-hidden="true">E</span> Esportik</a>
		<div>
			<p>Faculdade Católica da Paraíba</p>
			<p class="event">Semana Acadêmica de <strong>Educação Física</strong></p>
		</div>
	</aside>

	<section aria-labelledby="signup-title">
		<h1 id="signup-title">Criar conta</h1>
		{#if form?.success || form?.createdWithoutId}
			<p role="status">
				{form.success
					? 'Sua conta foi criada com sucesso.'
					: 'O serviço informou que o cadastro foi criado. Tente entrar com seu e-mail e senha.'}
			</p>
			<a href="/entrar" data-sveltekit-reload>Entrar</a>
		{:else}
			<p>Preencha seus dados de aluno da Faculdade.</p>

			{#if form?.message}
				<p class="error" role="alert">{form.message}</p>
			{/if}

			<form method="POST" use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					try {
						await update();
					} finally {
						submitting = false;
					}
				};
			}}>
				<label>
					Nome completo
					<input name="name" autocomplete="name" required minlength="3" maxlength="50"
						value={form?.values?.name ?? ''} />
				</label>
				<label>
					E-mail
					<input name="email" type="email" autocomplete="email" required
						value={form?.values?.email ?? ''} />
				</label>
				<div class="row">
					<label>
						Senha
						<input name="password" type="password" autocomplete="new-password" required
							minlength="6" maxlength="24" />
					</label>
					<label>
						Telefone com DDD
						<input name="phoneNumber" type="tel" autocomplete="tel-national" required
							minlength="11" maxlength="11" placeholder="83999999999"
							value={form?.values?.phoneNumber ?? ''} />
					</label>
				</div>
				<div class="row">
					<label>
						Curso
						<input name="degreeProgram" required value={form?.values?.degreeProgram ?? ''} />
					</label>
					<label>
						Matrícula
						<input name="registration" required minlength="6" maxlength="6"
							placeholder="6 caracteres" value={form?.values?.registration ?? ''} />
					</label>
				</div>
				<button disabled={submitting}>{submitting ? 'Criando conta…' : 'Criar conta'}</button>
			</form>

			<p>Já tem conta? <a href="/entrar" data-sveltekit-reload>Entrar</a></p>
		{/if}
	</section>
</main>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
	}

	main {
		min-height: 100vh;
		display: grid;
		grid-template-columns: 1fr 1fr;
		background: #f7f5f0;
		color: #102247;
	}

	aside {
		display: grid;
		grid-template-rows: auto 1fr;
		align-items: center;
		padding: 28px clamp(24px, 5vw, 72px);
		background: #102247;
		color: #fffdfa;
	}

	.brand {
		color: inherit;
		text-decoration: none;
		text-transform: uppercase;
		font-weight: 800;
	}

	.brand span {
		display: inline-grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 6px;
		background: #f8c637;
		color: #102247;
	}

	aside p:first-child {
		color: #f8c637;
		font-size: 0.8rem;
		font-weight: 700;
		text-transform: uppercase;
	}

	.event {
		max-width: 14ch;
		margin: 0;
		font-size: clamp(2rem, 4vw, 4rem);
		font-weight: 800;
		line-height: 1.05;
		text-transform: uppercase;
	}

	.event strong { color: #f8c637; }

	section {
		align-self: center;
		width: min(420px, calc(100% - 48px));
		margin: 32px auto;
	}

	h1 { margin: 0; text-transform: uppercase; }
	section p { margin: 6px 0 20px; }
	.error { color: #a12020; }
	form { display: grid; gap: 14px; margin-bottom: 18px; }
	.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
	label { display: grid; gap: 5px; font-size: 0.9rem; }

	input, button {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: 9px 10px;
		border: 1px solid #a4a8b0;
		border-radius: 6px;
		font: inherit;
	}

	button { background: #102247; color: white; cursor: pointer; }
	button:disabled { opacity: 0.7; }
	section a { color: inherit; }
</style>
