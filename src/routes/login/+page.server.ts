import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { login } from '$lib/api';
import { setSession } from '$lib/server/session';
import { ApiError } from '$lib/api';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) throw redirect(302, '/entries');
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, fetch }) => {
		const form = await request.formData();
		const username = String(form.get('username') ?? '').trim();
		const password = String(form.get('password') ?? '');

		if (!username || !password) {
			return fail(400, { error: 'Enter your username and password.', username });
		}

		try {
			const res = await login(fetch, username, password);
			setSession(cookies, res.access, res.refresh, res.user);
		} catch (e) {
			const msg = e instanceof ApiError ? e.message : 'Login failed. Please try again.';
			return fail(401, { error: msg, username });
		}
		throw redirect(303, '/entries');
	}
};
