import { API_BASE_URL } from '$app/env/private';

type Ticket = {
	id: string;
	registrationId: string;
	ticketCode: string;
	status: 'VALID' | 'USED' | 'CANCELLED';
};

export type TicketEntry = { ticketCode: string; validatedAt?: string };

export async function validateTicket(fetch: typeof globalThis.fetch, accessToken: string, code: string) {
	if (!API_BASE_URL) throw new Error('API_BASE_URL is missing');

	const response = await fetch(new URL(`/tickets/${encodeURIComponent(code)}/validate`, API_BASE_URL), {
		method: 'POST',
		headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` },
		credentials: 'omit',
		redirect: 'error',
		signal: AbortSignal.timeout(5000)
	});
	const body = await response.json().catch(() => null);
	if (response.ok) {
		if (body?.status !== 'USED' || typeof body.ticketCode !== 'string' || !body.ticketCode) {
			throw new Error('POST /tickets/{code}/validate did not confirm ticket use');
		}
		const entry: TicketEntry = { ticketCode: body.ticketCode };
		if (typeof body.validatedAt === 'string' && Number.isFinite(Date.parse(body.validatedAt))) {
			entry.validatedAt = body.validatedAt;
		}
		return { ok: true, entry } as const;
	}
	const message = [body?.detail, body?.message].find(
		(value): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= 300
	);
	return { ok: false, status: response.status, message } as const;
}

export async function getMyTickets(fetch: typeof globalThis.fetch, accessToken: string): Promise<Ticket[]> {
	if (!API_BASE_URL) throw new Error('API_BASE_URL is missing');

	const response = await fetch(new URL('/tickets/me', API_BASE_URL), {
		headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` },
		credentials: 'omit',
		redirect: 'error',
		signal: AbortSignal.timeout(5000)
	});
	if (!response.ok) throw new Error(`GET /tickets/me returned HTTP ${response.status}`);

	const tickets = await response.json();
	if (!Array.isArray(tickets) || !tickets.every((ticket) =>
		typeof ticket?.id === 'string' &&
		typeof ticket.registrationId === 'string' &&
		typeof ticket.ticketCode === 'string' && ticket.ticketCode.length > 0 &&
		['VALID', 'USED', 'CANCELLED'].includes(ticket.status)
	)) {
		throw new Error('GET /tickets/me returned invalid ticket data');
	}
	return tickets;
}

export async function getTicketQr(fetch: typeof globalThis.fetch, accessToken: string, code: string) {
	if (!API_BASE_URL) throw new Error('API_BASE_URL is missing');

	return fetch(new URL(`/tickets/${encodeURIComponent(code)}/qr`, API_BASE_URL), {
		headers: { Accept: 'image/png', Authorization: `Bearer ${accessToken}` },
		credentials: 'omit',
		redirect: 'error',
		signal: AbortSignal.timeout(5000)
	});
}
