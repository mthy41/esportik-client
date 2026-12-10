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
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(signup),
		signal: AbortSignal.timeout(5000)
	});

	return response;
}
