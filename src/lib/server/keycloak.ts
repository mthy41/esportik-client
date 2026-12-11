import { KEYCLOAK_CLIENT_ID, KEYCLOAK_ISSUER } from '$app/env/private';

function endpoint(name: string) {
	return new URL(`${KEYCLOAK_ISSUER.replace(/\/$/, '')}/protocol/openid-connect/${name}`);
}

function callbackUrl(origin: string) {
	return new URL('/entrar/callback', origin).href;
}

function hasAdminRole(accessToken: string) {
	try {
		// Inspect the token received directly from Keycloak's token endpoint.
		const payload = accessToken.split('.')[1];
		const claims = JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/')));
		const roles = claims?.realm_access?.roles;
		return Array.isArray(roles) && roles.includes('ADMIN');
	} catch {
		return false;
	}
}

export function authorizationUrl(origin: string, state: string, challenge: string) {
	const url = endpoint('auth');
	url.search = new URLSearchParams({
		client_id: KEYCLOAK_CLIENT_ID,
		redirect_uri: callbackUrl(origin),
		response_type: 'code',
		scope: 'openid profile',
		state,
		code_challenge: challenge,
		code_challenge_method: 'S256'
	}).toString();
	return url;
}

export async function signInWithCode(
	fetch: typeof globalThis.fetch,
	origin: string,
	code: string,
	verifier: string
) {
	const response = await fetch(endpoint('token'), {
		method: 'POST',
		redirect: 'error',
		body: new URLSearchParams({
			grant_type: 'authorization_code',
			client_id: KEYCLOAK_CLIENT_ID,
			redirect_uri: callbackUrl(origin),
			code,
			code_verifier: verifier
		}),
		signal: AbortSignal.timeout(5000)
	});
	if (!response.ok) throw new Error('Keycloak recusou o código de acesso');

	const tokens = await response.json();
	if (
		typeof tokens.access_token !== 'string' ||
		typeof tokens.id_token !== 'string' ||
		!Number.isFinite(tokens.expires_in) ||
		tokens.expires_in <= 0
	) {
		throw new Error('Resposta de autenticação inválida');
	}

	const userInfoResponse = await fetch(endpoint('userinfo'), {
		headers: { Authorization: `Bearer ${tokens.access_token}` },
		redirect: 'error',
		signal: AbortSignal.timeout(5000)
	});
	if (!userInfoResponse.ok) throw new Error('Não foi possível consultar o usuário autenticado');

	const user = await userInfoResponse.json();
	if (typeof user.sub !== 'string' || !user.sub) throw new Error('Usuário inválido');

	return {
		name: [user.name, user.preferred_username].find(
			(value): value is string => typeof value === 'string' && value.trim().length > 0
		) ?? 'Participante',
		idToken: tokens.id_token,
		accessToken: tokens.access_token,
		isAdmin: hasAdminRole(tokens.access_token),
		expiresAt: Date.now() + tokens.expires_in * 1000
	};
}

export function logoutUrl(origin: string, idToken: string) {
	const url = endpoint('logout');
	url.searchParams.set('id_token_hint', idToken);
	url.searchParams.set('post_logout_redirect_uri', new URL('/', origin).href);
	return url;
}
