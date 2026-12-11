import { redirect } from '@sveltejs/kit';
import { signInWithCode } from '#lib/server/keycloak.js';
import { startSession } from '#lib/server/session.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ cookies, fetch, url, setHeaders }) => {
	const [state, verifier] = (cookies.get('esportik_login') ?? '').split('.');
	const code = url.searchParams.get('code');

	setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
	cookies.delete('esportik_login', { path: '/entrar/callback' });

	if (!state || !verifier || !code || state !== url.searchParams.get('state')) {
		redirect(303, '/?login=erro');
	}

	try {
		const session = await signInWithCode(fetch, url.origin, code, verifier);
		startSession(cookies, session);
	} catch {
		redirect(303, '/?login=erro');
	}
	redirect(303, '/');
};
