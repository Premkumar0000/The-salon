import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getServices, createService, updateService, deleteService, ApiError } from '$lib/api';

export const load: PageServerLoad = async ({ locals, fetch }) => {
	try {
		const services = await getServices(fetch, locals.accessToken!);
		return { services };
	} catch (e) {
		if (e instanceof ApiError) throw error(e.status, e.message);
		throw error(500, 'Failed to load services.');
	}
};

export const actions: Actions = {
	save: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		const id = Number(f.get('id') ?? 0);
		const body = {
			name: String(f.get('name') ?? ''),
			duration_min: Number(f.get('duration_min') ?? 30),
			price: Number(f.get('price') ?? 0),
			status: String(f.get('status') ?? 'active'),
			sort_order: Number(f.get('sort_order') ?? 0)
		};
		try {
			if (id > 0) await updateService(fetch, token, id, body);
			else await createService(fetch, token, body);
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not save service.' });
		}
	},
	delete: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		try {
			await deleteService(fetch, token, Number(f.get('id')));
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not delete service.' });
		}
	}
};
