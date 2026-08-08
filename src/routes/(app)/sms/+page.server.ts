import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { listDevices, createDevice, deleteDevice, listSmsLog, requeueSms, ApiError } from '$lib/api';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	const token = locals.accessToken!;
	const page = Number(url.searchParams.get('log_page') ?? 1);
	try {
		const [devices, log] = await Promise.all([
			listDevices(fetch, token),
			listSmsLog(fetch, token, page)
		]);
		return { devices, log, logPage: page };
	} catch (e) {
		if (e instanceof ApiError) throw error(e.status, e.message);
		throw error(500, 'Failed to load SMS gateway.');
	}
};

export const actions: Actions = {
	addDevice: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		try {
			const device = await createDevice(fetch, token, {
				label: String(f.get('label') ?? 'Device'),
				daily_quota: Number(f.get('daily_quota') ?? 100)
			});
			// Return the one-time token + pairing info to show the user.
			return { ok: true, newDevice: device };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not add device.' });
		}
	},
	deleteDevice: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		try {
			await deleteDevice(fetch, token, Number(f.get('id')));
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not remove device.' });
		}
	},
	requeue: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		try {
			await requeueSms(fetch, token, Number(f.get('id')));
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not requeue.' });
		}
	}
};
