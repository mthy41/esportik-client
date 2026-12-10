import { getModalities } from '#lib/server/modalities.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch }) => {
	try {
		return { modalities: await getModalities(fetch), unavailable: false };
	} catch (error) {
		console.error('Não foi possível carregar as modalidades.', error);
		return { modalities: [], unavailable: true };
	}
};
