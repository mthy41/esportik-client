import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	API_BASE_URL: { schema: (value) => value },
	KEYCLOAK_ISSUER: { schema: (value) => value || 'http://localhost:8080/realms/esportik' },
	KEYCLOAK_CLIENT_ID: { schema: (value) => value || 'esportik-web' }
});
