import { fail } from '@sveltejs/kit';
import { registerAccount, type SignupRequest } from '#lib/server/signup.js';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, fetch }) => {
		const form = await request.formData();

		function read(name: keyof SignupRequest) {
			const value = form.get(name);
			return typeof value === 'string' ? value : '';
		}

		const values = {
			name: read('name').trim(),
			email: read('email').trim(),
			phoneNumber: read('phoneNumber').trim(),
			registration: read('registration').trim(),
			degreeProgram: read('degreeProgram').trim()
		};
		const password = read('password');

		if (
			values.name.length < 3 ||
			values.name.length > 50 ||
			!values.email ||
			password.length < 6 ||
			password.length > 24 ||
			values.phoneNumber.length !== 11 ||
			values.registration.length !== 6 ||
			!values.degreeProgram
		) {
			return fail(400, { values, message: 'Confira os dados do cadastro e tente novamente.' });
		}

		try {
			const { status, confirmed } = await registerAccount(fetch, { ...values, password });
			if (confirmed) return { success: true };
			if (status === 201) return { createdWithoutId: true };

			if (status >= 200 && status < 300) {
				console.error(`POST /auth/register retornou HTTP ${status} sem o ID de cadastro esperado.`);
				return fail(502, {
					values,
					message: 'O servidor não confirmou o cadastro. Confira se a conta foi criada antes de tentar novamente.'
				});
			}
			if (status === 409) {
				return fail(409, {
					values,
					message: 'Já pode existir uma conta com este e-mail ou matrícula. Confira os dados informados.'
				});
			}

			if (status === 400 || status === 422) {
				return fail(status, { values, message: 'O cadastro foi recusado. Confira os dados informados.' });
			}

			console.error(`POST /auth/register retornou HTTP ${status}`);
		} catch {
			console.error('Não foi possível obter uma resposta de POST /auth/register.');
		}

		return fail(502, {
			values,
			message: 'Não foi possível concluir o cadastro. Confira se a conta foi criada antes de tentar novamente.'
		});
	}
};
