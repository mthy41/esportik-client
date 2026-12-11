import type { Cookies } from '@sveltejs/kit';
import type { TicketEntry } from './tickets.js';

type Session = {
	name: string;
	idToken: string;
	accessToken: string;
	isAdmin: boolean;
	expiresAt: number;
	ticketEntries?: TicketEntry[];
};

const sessions = new Map<string, Session>();
const cookie = 'esportik_session';

export function readSession(cookies: Cookies) {
	const id = cookies.get(cookie);
	if (!id) return;

	const session = sessions.get(id);
	if (session && session.expiresAt > Date.now()) return session;

	clearSession(cookies);
}

export function clearSession(cookies: Cookies) {
	const id = cookies.get(cookie);
	if (id) sessions.delete(id);
	cookies.delete(cookie, { path: '/' });
}

export function startSession(cookies: Cookies, session: Session) {
	clearSession(cookies);
	for (const [id, existing] of sessions) {
		if (existing.expiresAt <= Date.now()) sessions.delete(id);
	}

	const id = crypto.randomUUID();
	sessions.set(id, session);
	cookies.set(cookie, id, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		expires: new Date(session.expiresAt)
	});
}
