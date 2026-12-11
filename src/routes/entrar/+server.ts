import { redirect } from '@sveltejs/kit';
import { authorizationUrl } from '#lib/server/keycloak.js';
import type { RequestHandler } from './$types';

function base64Url(bytes: Uint8Array) {
	return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export const GET: RequestHandler = async ({ cookies, url, setHeaders }) => {
	const state = base64Url(crypto.getRandomValues(new Uint8Array(32)));
	const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
	const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
	const challenge = base64Url(new Uint8Array(hash));

	setHeaders({ 'cache-control': 'no-store' });
	cookies.set('esportik_login', `${state}.${verifier}`, {
		path: '/entrar/callback',
		maxAge: 300,
		httpOnly: true,
		sameSite: 'lax'
	});
	const location = authorizationUrl(url.origin, state, challenge);
	redirect(303, location, { external: [location.origin] });
};
