import { getMyRegistrations } from '#lib/server/registrations.js';
import { readSession } from '#lib/server/session.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, fetch, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const session = readSession(cookies);
	if (!session) return { name: undefined, registrations: [], unavailable: false };

	try {
		const registrations = await getMyRegistrations(fetch, session.accessToken);
		return { name: session.name, registrations, unavailable: false };
	} catch (error) {
		console.error('Não foi possível carregar as inscrições.', error);
		return { name: session.name, registrations: [], unavailable: true };
	}
};
