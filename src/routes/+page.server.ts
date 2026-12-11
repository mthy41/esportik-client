import { fail, redirect } from '@sveltejs/kit';
import { getModalities } from '#lib/server/modalities.js';
import { createRegistration, getMyRegistrations } from '#lib/server/registrations.js';
import { readSession } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, fetch, url, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const session = readSession(cookies);
	const loginFailed = url.searchParams.get('login') === 'erro';
	const loadedAt = Date.now();
	const [modalities, registrations] = await Promise.allSettled([
		getModalities(fetch),
		session ? getMyRegistrations(fetch, session.accessToken) : []
	]);
	if (modalities.status === 'rejected') {
		console.error('Não foi possível carregar as modalidades.', modalities.reason);
	}
	if (registrations.status === 'rejected') {
		console.error('Não foi possível carregar as inscrições.', registrations.reason);
	}
	const registeredIds = registrations.status === 'fulfilled'
		? registrations.value.filter(({ status }) => status !== 'CANCELLED').map(({ modality }) => modality.id)
		: null;

	return {
		name: session?.name,
		loginFailed,
		loadedAt,
		modalities: modalities.status === 'fulfilled' ? modalities.value : [],
		unavailable: modalities.status === 'rejected',
		registeredModalityIds: registeredIds?.every((id) => typeof id === 'string') ? registeredIds : null
	};
};

export const actions: Actions = {
	enroll: async ({ cookies, fetch, request }) => {
		const session = readSession(cookies);
		if (!session) return fail(401, { message: 'Entre para se inscrever.' });

		const modalityId = (await request.formData()).get('modalityId');
		if (
			typeof modalityId !== 'string' ||
			!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(modalityId)
		) {
			return fail(400, { message: 'Modalidade inválida.' });
		}

		const unconfirmed = 'Não foi possível confirmar a inscrição. Confira Minhas inscrições antes de tentar novamente.';
		let result;
		try {
			result = await createRegistration(fetch, session.accessToken, modalityId);
		} catch (error) {
			console.error('Não foi possível obter uma resposta para a inscrição.', error);
			return fail(502, { message: unconfirmed });
		}

		if (result.ok) redirect(303, '/minhas-inscricoes');
		if (result.status === 401) return fail(401, { message: 'Entre novamente para se inscrever.' });
		if (result.status === 403) return fail(403, { message: 'Esta conta não tem permissão para se inscrever.' });
		if (result.status >= 400 && result.status < 500) {
			return fail(result.status, {
				message: 'A inscrição foi recusada. Confira o período, as vagas e suas inscrições.'
			});
		}

		console.error(`POST /modalities/{id}/registration retornou HTTP ${result.status}.`);
		return fail(502, { message: unconfirmed });
	}
};
