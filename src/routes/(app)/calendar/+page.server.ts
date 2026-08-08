import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { listBlocked, createBlocked, deleteBlocked, listBookings, ApiError } from '$lib/api';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	const token = locals.accessToken!;
	// Default window: this month ± surrounding, or a supplied range.
	const now = new Date();
	const from = url.searchParams.get('from') ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
	const toDate = new Date(now.getFullYear(), now.getMonth() + 2, 0);
	const to = url.searchParams.get('to') ?? `${toDate.getFullYear()}-${String(toDate.getMonth() + 1).padStart(2, '0')}-${String(toDate.getDate()).padStart(2, '0')}`;

	try {
		const [blocked, bookings] = await Promise.all([
			listBlocked(fetch, token, from, to),
			listBookings(fetch, token, { from, to, per_page: 100 })
		]);
		return { blocked, bookings: bookings.items, from, to };
	} catch (e) {
		if (e instanceof ApiError) throw error(e.status, e.message);
		throw error(500, 'Failed to load calendar.');
	}
};

export const actions: Actions = {
	block: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		const wholeDay = f.get('whole_day') === 'on';
		try {
			await createBlocked(fetch, token, {
				block_date: String(f.get('block_date') ?? ''),
				block_time: wholeDay ? null : String(f.get('block_time') ?? ''),
				type: String(f.get('type') ?? 'busy'),
				reason: String(f.get('reason') ?? '')
			});
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not add block.' });
		}
	},
	unblock: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		try {
			await deleteBlocked(fetch, token, Number(f.get('id')));
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not remove block.' });
		}
	}
};
