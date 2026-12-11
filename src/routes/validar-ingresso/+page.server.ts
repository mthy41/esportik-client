import { fail, redirect } from '@sveltejs/kit';
import { readSession } from '#lib/server/session.js';
import { validateTicket } from '#lib/server/tickets.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const session = readSession(cookies);
	if (!session?.isAdmin) redirect(303, '/');
	return { name: session.name, entries: session.ticketEntries ?? [] };
};

export const actions: Actions = {
	default: async ({ cookies, fetch, request }) => {
		const session = readSession(cookies);
		if (!session?.isAdmin) return fail(403, { code: '', message: 'Entre com uma conta de administrador.' });
		const value = (await request.formData()).get('code');
		const code = typeof value === 'string' ? value.trim() : '';
		if (!code || code === '.' || code === '..') return fail(400, { code, message: 'Informe o código do ingresso.' });

		const unconfirmed = 'Não foi possível confirmar a validação do ingresso.';
		let result;
		try {
			result = await validateTicket(fetch, session.accessToken, code);
		} catch (error) {
			console.error('Não foi possível obter uma resposta para a validação do ingresso.', error);
			return fail(502, { code, message: unconfirmed });
		}
		if (result.ok) {
			session.ticketEntries = [
				result.entry,
				...(session.ticketEntries ?? []).filter((entry) => entry.ticketCode !== result.entry.ticketCode)
			].slice(0, 10);
			return { code: '', message: 'Ingresso validado com sucesso.', validated: true };
		}
		if (result.status === 401 || result.status === 403) {
			return fail(result.status, { code, message: 'Entre novamente com uma conta de administrador.' });
		}
		if (result.status >= 400 && result.status < 500) {
			const message = result.message ?? (result.status === 404
				? 'Ingresso não encontrado.'
				: 'Ingresso recusado. Confira se o código está correto e se o ingresso ainda pode ser usado.');
			return fail(result.status, { code, message });
		}
		return fail(502, { code, message: unconfirmed });
	}
};
