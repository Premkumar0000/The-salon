import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { listBookings, createBooking, updateBooking, deleteBooking, getServices, markServiced, ApiError } from '$lib/api';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	const token = locals.accessToken!;
	const q = {
		page: Number(url.searchParams.get('page') ?? 1),
		per_page: Number(url.searchParams.get('per_page') ?? 15),
		search: url.searchParams.get('search') ?? '',
		status: url.searchParams.get('status') ?? '',
		from: url.searchParams.get('from') ?? '',
		to: url.searchParams.get('to') ?? '',
		orderby: url.searchParams.get('orderby') ?? 'created_at',
		order: (url.searchParams.get('order') ?? 'DESC') as 'ASC' | 'DESC'
	};

	try {
		const [bookings, services] = await Promise.all([
			listBookings(fetch, token, q),
			getServices(fetch, token)
		]);
		return { bookings, services, query: q };
	} catch (e) {
		if (e instanceof ApiError) throw error(e.status, e.message);
		throw error(500, 'Failed to load entries.');
	}
};

export const actions: Actions = {
	create: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		const service_ids = String(f.get('service_ids') ?? '')
			.split(',')
			.map((n) => Number(n))
			.filter(Boolean);
		try {
			await createBooking(fetch, token, {
				customer_name: String(f.get('customer_name') ?? ''),
				customer_phone: String(f.get('customer_phone') ?? ''),
				booking_date: String(f.get('booking_date') ?? ''),
				booking_time: String(f.get('booking_time') ?? ''),
				service_ids,
				special_requests: String(f.get('special_requests') ?? ''),
				status: String(f.get('status') ?? 'confirmed')
			});
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not create booking.' });
		}
	},

	update: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		const id = Number(f.get('id'));
		try {
			await updateBooking(fetch, token, id, {
				customer_name: String(f.get('customer_name') ?? ''),
				customer_phone: String(f.get('customer_phone') ?? ''),
				booking_date: String(f.get('booking_date') ?? ''),
				booking_time: String(f.get('booking_time') ?? ''),
				status: String(f.get('status') ?? ''),
				special_requests: String(f.get('special_requests') ?? '')
			});
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not update booking.' });
		}
	},

	delete: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		try {
			await deleteBooking(fetch, token, Number(f.get('id')));
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not delete booking.' });
		}
	},

	// The "serviced" checkbox: marks the booking completed AND queues the
	// thank-you SMS to the customer.
	serviced: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		try {
			await markServiced(fetch, token, Number(f.get('id')));
			return { ok: true, serviced: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not mark serviced.' });
		}
	}
};
