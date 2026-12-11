import { API_BASE_URL } from '$app/env/private';
import type { Modality } from './modalities.js';

type Registration = {
	id: string;
	status: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
	registeredAt: string;
	modality: Pick<Modality, 'name'> & { id?: Modality['id'] };
};

export async function createRegistration(
	fetch: typeof globalThis.fetch,
	accessToken: string,
	modalityId: string
) {
	if (!API_BASE_URL) throw new Error('API_BASE_URL is missing');

	const response = await fetch(new URL(`/modalities/${modalityId}/registration`, API_BASE_URL), {
		method: 'POST',
		headers: { Authorization: `Bearer ${accessToken}` },
		credentials: 'omit',
		redirect: 'error',
		signal: AbortSignal.timeout(5000)
	});
	return { ok: response.ok, status: response.status };
}

export async function getMyRegistrations(
	fetch: typeof globalThis.fetch,
	accessToken: string
): Promise<Registration[]> {
	if (!API_BASE_URL) throw new Error('API_BASE_URL is missing');

	const response = await fetch(new URL('/registrations/me', API_BASE_URL), {
		headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` },
		credentials: 'omit',
		redirect: 'error',
		signal: AbortSignal.timeout(5000)
	});
	if (!response.ok) throw new Error(`GET /registrations/me returned HTTP ${response.status}`);

	const data = await response.json();
	if (
		!Array.isArray(data) ||
		!data.every((registration) =>
			typeof registration?.id === 'string' &&
			['PENDING', 'CONFIRMED', 'CANCELLED'].includes(registration.status) &&
			typeof registration.registeredAt === 'string' &&
			Number.isFinite(Date.parse(registration.registeredAt)) &&
			typeof registration.modality?.name === 'string'
		)
	) {
		throw new Error('GET /registrations/me returned invalid registration data');
	}
	return data;
}
