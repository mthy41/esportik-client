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

type NewModality = Pick<Modality, 'name' | 'numSpots' | 'registrationValue' | 'registrationStartDate' | 'registrationEndDate'> & {
	description?: string;
};

export async function createModality(
	fetch: typeof globalThis.fetch,
	accessToken: string,
	modality: NewModality
) {
	if (!API_BASE_URL) throw new Error('API_BASE_URL is missing');

	const response = await fetch(new URL('/modalities', API_BASE_URL), {
		method: 'POST',
		headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
		body: JSON.stringify(modality),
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
