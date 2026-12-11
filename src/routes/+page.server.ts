import { getModalities } from '#lib/server/modalities.js';
import { readSession } from '#lib/server/session.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, fetch, url, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const name = readSession(cookies)?.name;
	const loginFailed = url.searchParams.get('login') === 'erro';
	try {
		return { name, loginFailed, modalities: await getModalities(fetch), unavailable: false };
	} catch (error) {
		console.error('Não foi possível carregar as modalidades.', error);
		return { name, loginFailed, modalities: [], unavailable: true };
	}
};
