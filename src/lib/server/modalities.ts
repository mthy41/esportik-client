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
