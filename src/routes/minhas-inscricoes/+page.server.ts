import { redirect } from '@sveltejs/kit';
import { getMyRegistrations } from '#lib/server/registrations.js';
import { readSession } from '#lib/server/session.js';
import { getMyTickets } from '#lib/server/tickets.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, fetch, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const session = readSession(cookies);
	if (session?.isAdmin) redirect(303, '/');
	if (!session) return { name: undefined, registrations: [], unavailable: false, tickets: [], ticketsUnavailable: false };

	const [registrations, tickets] = await Promise.allSettled([
		getMyRegistrations(fetch, session.accessToken),
		getMyTickets(fetch, session.accessToken)
	]);
	if (registrations.status === 'rejected') {
		console.error('Não foi possível carregar as inscrições.', registrations.reason);
	}
	if (tickets.status === 'rejected') {
		console.error('Não foi possível carregar os ingressos.', tickets.reason);
	}
	return {
		name: session.name,
		registrations: registrations.status === 'fulfilled' ? registrations.value : [],
		unavailable: registrations.status === 'rejected',
		tickets: tickets.status === 'fulfilled' ? tickets.value : [],
		ticketsUnavailable: tickets.status === 'rejected'
	};
};
