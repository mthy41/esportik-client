import { error, redirect } from '@sveltejs/kit';
import { logoutUrl } from '#lib/server/keycloak.js';
import { clearSession, readSession } from '#lib/server/session.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies, request, url, setHeaders }) => {
	if (request.headers.get('origin') !== url.origin) error(403);

	setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
	const session = readSession(cookies);
	clearSession(cookies);
	if (!session) redirect(303, '/');

	const location = logoutUrl(url.origin, session.idToken);
	redirect(303, location, { external: [location.origin] });
};
