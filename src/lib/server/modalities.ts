import { API_BASE_URL } from '$app/env/private';

export type Modality = {
	id: string;
	name: string;
	registrationValue: number;
	numSpots: number;
	availableNumSpots: number;
	registrationStartDate: string;
	registrationEndDate: string;
};

type ModalityInput = Pick<Modality, 'name' | 'numSpots' | 'registrationValue' | 'registrationStartDate' | 'registrationEndDate'> & {
	description?: string;
};

export type ModalityForm = {
	mode: 'create' | 'edit';
	id?: string;
	values?: Record<keyof ModalityInput, string>;
	message?: string;
};

export function createModality(fetch: typeof globalThis.fetch, accessToken: string, modality: ModalityInput) {
	return writeModality(fetch, accessToken, '/modalities', 'POST', modality);
}

export function updateModality(fetch: typeof globalThis.fetch, accessToken: string, id: string, modality: ModalityInput) {
	return writeModality(fetch, accessToken, `/modalities/${encodeURIComponent(id)}`, 'PUT', modality);
}

export function deleteModality(fetch: typeof globalThis.fetch, accessToken: string, id: string) {
	return writeModality(fetch, accessToken, `/modalities/${encodeURIComponent(id)}`, 'DELETE');
}

async function writeModality(
	fetch: typeof globalThis.fetch,
	accessToken: string,
	path: string,
	method: 'POST' | 'PUT' | 'DELETE',
	modality?: ModalityInput
) {
	if (!API_BASE_URL) throw new Error('API_BASE_URL is missing');

	const response = await fetch(new URL(path, API_BASE_URL), {
		method,
		headers: {
			Authorization: `Bearer ${accessToken}`,
			...(modality && { 'Content-Type': 'application/json' })
		},
		body: modality ? JSON.stringify(modality) : undefined,
		credentials: 'omit',
		redirect: 'error',
		signal: AbortSignal.timeout(5000)
	});
	let message: string | undefined;
	if (response.status >= 400 && response.status < 500) {
		const body = await response.json().catch(() => null);
		message = [body?.detail, body?.message].find(
			(value): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= 300
		);
	}
	return { ok: response.ok, status: response.status, message };
}

export async function getModalities(fetch: typeof globalThis.fetch): Promise<Modality[]> {
	if (!API_BASE_URL) throw new Error('API_BASE_URL is missing');

	const response = await fetch(new URL('/modalities', API_BASE_URL), {
		headers: { Accept: 'application/json' },
		signal: AbortSignal.timeout(5000)
	});

	if (!response.ok) throw new Error(`GET /modalities returned HTTP ${response.status}`);

	const data = await response.json();
	if (!Array.isArray(data)) throw new Error('GET /modalities did not return a list');

	return data;
}
