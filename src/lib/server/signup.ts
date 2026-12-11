import { API_BASE_URL } from '$app/env/private';

export type SignupRequest = {
	name: string;
	email: string;
	password: string;
	phoneNumber: string;
	registration: string;
	degreeProgram: string;
};

export async function registerAccount(fetch: typeof globalThis.fetch, signup: SignupRequest) {
	if (!API_BASE_URL) throw new Error('API_BASE_URL is missing');

	const response = await fetch(new URL('/auth/register', API_BASE_URL), {
		method: 'POST',
		redirect: 'manual',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(signup),
		signal: AbortSignal.timeout(5000)
	});

	if (!response.ok) return { status: response.status, confirmed: false };

	const body = (await response.text()).trim();
	const id = body.startsWith('"') && body.endsWith('"') ? body.slice(1, -1) : body;
	const confirmed = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);
	return { status: response.status, confirmed };
}
