import { error } from '@sveltejs/kit';
import { readSession } from '#lib/server/session.js';
import { getTicketQr } from '#lib/server/tickets.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ cookies, fetch, params, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const session = readSession(cookies);
	if (!session) error(401);

	let response;
	try {
		response = await getTicketQr(fetch, session.accessToken, params.code);
	} catch (cause) {
		console.error('Não foi possível carregar o QR code do ingresso.', cause);
		error(502);
	}
	if (response.status === 401) error(401);
	if (response.status === 403 || response.status === 404) error(404);
	if (!response.ok || response.headers.get('content-type')?.split(';')[0]?.trim() !== 'image/png' || !response.body) {
		error(502);
	}

	return new Response(response.body, {
		headers: { 'content-type': 'image/png', 'x-content-type-options': 'nosniff' }
	});
};
