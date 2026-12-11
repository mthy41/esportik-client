import { fail, redirect } from '@sveltejs/kit';
import { createModality, getModalities } from '#lib/server/modalities.js';
import { createRegistration, getMyRegistrations } from '#lib/server/registrations.js';
import { readSession } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

function validDateTime(value: string) {
	if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
	const date = new Date(`${value}Z`);
	return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === value;
}

export const load: PageServerLoad = async ({ cookies, fetch, url, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const session = readSession(cookies);
	const loginFailed = url.searchParams.get('login') === 'erro';
	const loadedAt = Date.now();
	const [modalities, registrations] = await Promise.allSettled([
		getModalities(fetch),
		session && !session.isAdmin ? getMyRegistrations(fetch, session.accessToken) : []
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
		isAdmin: session?.isAdmin ?? false,
		modalityCreated: url.searchParams.get('modalidade') === 'criada',
		loginFailed,
		loadedAt,
		modalities: modalities.status === 'fulfilled' ? modalities.value : [],
		unavailable: modalities.status === 'rejected',
		registeredModalityIds: registeredIds?.every((id) => typeof id === 'string') ? registeredIds : null
	};
};

export const actions: Actions = {
	create: async ({ cookies, fetch, request }) => {
		const session = readSession(cookies);
		if (!session?.isAdmin) {
			return fail(403, { creation: { values: undefined, message: 'Somente administradores podem criar modalidades.' } });
		}

		const form = await request.formData();
		function read(name: string) {
			const value = form.get(name);
			return typeof value === 'string' ? value.trim() : '';
		}
		const values = {
			name: read('name'),
			description: read('description'),
			numSpots: read('numSpots'),
			registrationValue: read('registrationValue'),
			registrationStartDate: read('registrationStartDate'),
			registrationEndDate: read('registrationEndDate')
		};
		const numSpots = Number(values.numSpots);
		const registrationValue = Number(values.registrationValue);
		function invalid(message: string) {
			return fail(400, { creation: { values, message } });
		}
		if (values.name.length < 5 || values.name.length > 50) {
			return invalid('Informe um nome com 5 a 50 caracteres.');
		}
		if (values.description.length > 255) return invalid('Use até 255 caracteres na descrição.');
		if (!Number.isInteger(numSpots) || numSpots < 1 || numSpots > 2147483647) {
			return invalid('Informe uma quantidade inteira de vagas entre 1 e 2.147.483.647.');
		}
		if (!values.registrationValue || !Number.isFinite(registrationValue) || registrationValue < 0) {
			return invalid('Informe uma taxa de inscrição igual ou maior que zero.');
		}
		if (!validDateTime(values.registrationStartDate)) return invalid('Informe uma data e hora válidas para o início das inscrições.');
		if (!validDateTime(values.registrationEndDate)) return invalid('Informe uma data e hora válidas para o fim das inscrições.');
		if (values.registrationEndDate <= values.registrationStartDate) {
			return invalid('O fim das inscrições precisa ser posterior ao início.');
		}

		const unconfirmed = 'Não foi possível confirmar a criação. Confira a lista de modalidades antes de tentar novamente.';
		let result;
		try {
			result = await createModality(fetch, session.accessToken, {
				...values, numSpots, registrationValue, description: values.description || undefined
			});
		} catch (error) {
			console.error('Não foi possível obter uma resposta para a criação da modalidade.', error);
			return fail(502, { creation: { values, message: unconfirmed } });
		}
		if (result.ok) redirect(303, '/?modalidade=criada');
		if (result.status === 401 || result.status === 403) {
			return fail(result.status, { creation: { values, message: 'Entre novamente com uma conta de administrador.' } });
		}
		if (result.status >= 400 && result.status < 500) {
			return fail(result.status, { creation: {
				values,
				message: result.message ?? `O serviço recusou a modalidade (HTTP ${result.status}). Confira os dados.`
			} });
		}
		return fail(502, { creation: { values, message: unconfirmed } });
	},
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
