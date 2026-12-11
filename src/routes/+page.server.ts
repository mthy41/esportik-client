import { fail, redirect } from '@sveltejs/kit';
import { modalityDeletionBlockReason } from '#lib/modality-availability.js';
import { createModality, deleteModality, getModalities, updateModality, type ModalityForm } from '#lib/server/modalities.js';
import { createRegistration, getMyRegistrations } from '#lib/server/registrations.js';
import { readSession } from '#lib/server/session.js';
import type { Action, Actions, PageServerLoad } from './$types';

function validDateTime(value: string) {
	if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
	const date = new Date(`${value}Z`);
	return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === value;
}

export const load: PageServerLoad = async ({ cookies, fetch, url, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const session = readSession(cookies);
	const loginFailed = url.searchParams.get('login') === 'erro';
	const modalityResult = url.searchParams.get('modalidade');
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
		modalityResult,
		loginFailed,
		loadedAt,
		modalities: modalities.status === 'fulfilled' ? modalities.value : [],
		unavailable: modalities.status === 'rejected',
		registeredModalityIds: registeredIds?.every((id) => typeof id === 'string') ? registeredIds : null
	};
};

function saveModality(mode: ModalityForm['mode']) {
	return async ({ cookies, fetch, request }: Parameters<Action>[0]) => {
		const session = readSession(cookies);
		if (!session?.isAdmin) {
			return fail(403, { modalityForm: { mode, message: 'Somente administradores podem gerenciar modalidades.' } satisfies ModalityForm });
		}

		const form = await request.formData();
		function read(name: string) {
			const value = form.get(name);
			return typeof value === 'string' ? value.trim() : '';
		}
		const id = mode === 'edit' ? read('modalityId') : undefined;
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
		function rejected(status: number, message: string) {
			return fail(status, { modalityForm: { mode, id, values, message } });
		}
		const invalid = (message: string) => rejected(400, message);
		if (mode === 'edit' && (!id || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))) {
			return invalid('Modalidade inválida. Feche o formulário e selecione a modalidade novamente.');
		}
		if (id && read('confirmDescription') !== 'yes') return invalid('Confirme a substituição da descrição.');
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
		if (!id && values.registrationEndDate <= values.registrationStartDate) {
			return invalid('O fim das inscrições precisa ser posterior ao início.');
		}

		const unconfirmed = 'Não foi possível confirmar a operação. Confira a lista de modalidades antes de tentar novamente.';
		const payload = { ...values, numSpots, registrationValue, description: values.description || undefined };
		let result;
		try {
			if (id) {
				const current = (await getModalities(fetch)).find((modality) => modality.id === id);
				if (!current) return rejected(404, 'Modalidade não encontrada.');
				if (!(Date.parse(current.registrationStartDate) > Date.now())) {
					return rejected(409, 'A modalidade só pode ser editada antes do início das inscrições.');
				}
				if (numSpots < current.numSpots - current.availableNumSpots) {
					return invalid('A quantidade de vagas não pode ser menor que o número de vagas ocupadas.');
				}
				if (current.registrationStartDate.slice(0, 16) === values.registrationStartDate) {
					payload.registrationStartDate = current.registrationStartDate;
				}
				if (current.registrationEndDate.slice(0, 16) === values.registrationEndDate) {
					payload.registrationEndDate = current.registrationEndDate;
				}
				if (payload.registrationEndDate <= payload.registrationStartDate) {
					return invalid('O fim das inscrições precisa ser posterior ao início.');
				}
				result = await updateModality(fetch, session.accessToken, id, payload);
			} else {
				result = await createModality(fetch, session.accessToken, payload);
			}
		} catch (error) {
			console.error('Não foi possível obter uma resposta ao salvar a modalidade.', error);
			return rejected(502, unconfirmed);
		}
		if (result.ok) redirect(303, id ? '/?modalidade=atualizada' : '/?modalidade=criada');
		if (result.status === 401 || result.status === 403) {
			return rejected(result.status, 'Entre novamente com uma conta de administrador.');
		}
		if (result.status >= 400 && result.status < 500) {
			return rejected(result.status, result.message ?? `O serviço recusou a modalidade (HTTP ${result.status}). Confira os dados.`);
		}
		return rejected(502, unconfirmed);
	};
}

export const actions: Actions = {
	create: saveModality('create'),
	edit: saveModality('edit'),
	delete: async ({ cookies, fetch, request }) => {
		const session = readSession(cookies);
		if (!session?.isAdmin) {
			return fail(403, { deletion: { id: undefined, message: 'Somente administradores podem excluir modalidades.' } });
		}
		const id = (await request.formData()).get('modalityId');
		function rejected(status: number, message: string) {
			return fail(status, { deletion: { id: typeof id === 'string' ? id : undefined, message } });
		}
		if (typeof id !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
			return rejected(400, 'Modalidade inválida.');
		}

		const unconfirmed = 'Não foi possível confirmar a exclusão. Confira a lista antes de tentar novamente.';
		let result;
		try {
			const modality = (await getModalities(fetch)).find((item) => item.id === id);
			if (!modality) return rejected(404, 'Modalidade não encontrada.');
			const blocked = modalityDeletionBlockReason(modality, Date.now());
			if (blocked) return rejected(409, blocked);
			result = await deleteModality(fetch, session.accessToken, id);
		} catch (error) {
			console.error('Não foi possível confirmar a exclusão da modalidade.', error);
			return rejected(502, unconfirmed);
		}
		if (result.ok) redirect(303, '/?modalidade=excluida');
		if (result.status === 401 || result.status === 403) {
			return rejected(result.status, 'Entre novamente com uma conta de administrador.');
		}
		if (result.status >= 400 && result.status < 500) {
			return rejected(result.status, result.message ?? `O serviço recusou a exclusão (HTTP ${result.status}).`);
		}
		console.error(`DELETE /modalities/{id} retornou HTTP ${result.status}.`);
		return rejected(502, 'Não foi possível excluir a modalidade. Pode haver inscrições vinculadas. Confira a lista antes de tentar novamente.');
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
