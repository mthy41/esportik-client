import type { Modality } from './server/modalities.js';

export function modalityDeletionBlockReason(modality: Modality, now: number) {
	if (Date.parse(modality.registrationStartDate) <= now && now <= Date.parse(modality.registrationEndDate)) {
		return 'A modalidade não pode ser excluída enquanto as inscrições estiverem abertas.';
	}
	if (modality.availableNumSpots < modality.numSpots) {
		return 'A modalidade possui inscrições e não pode ser excluída.';
	}
}
