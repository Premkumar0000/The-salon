/**
 * WordPress `salon/v1` API client.
 *
 * Isomorphic: pass a `fetch` (SvelteKit's `event.fetch` on the server, global
 * on the client). Admin calls take an access token sent via the X-SM-Token
 * header (NOT Authorization: Bearer — the WP site's OAuth middleware would
 * reject that before our route runs).
 */
import { PUBLIC_WP_API_URL, PUBLIC_EMBED_KEY } from '$env/static/public';
import type {
	Availability,
	Booking,
	BlockedSlot,
	NewDevice,
	Paginated,
	PublicConfig,
	Service,
	SmsDevice,
	SmsLogEntry
} from './types';

type Fetch = typeof fetch;

export const API_BASE = PUBLIC_WP_API_URL;

export class ApiError extends Error {
	status: number;
	code: string;
	constructor(status: number, code: string, message: string) {
		super(message);
		this.status = status;
		this.code = code;
	}
}

async function request<T>(
	fetchFn: Fetch,
	method: string,
	path: string,
	opts: { token?: string; body?: unknown; embed?: boolean; headers?: Record<string, string> } = {}
): Promise<{ data: T; res: Response }> {
	const headers: Record<string, string> = { Accept: 'application/json', ...(opts.headers ?? {}) };
	if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
	if (opts.token) headers['X-SM-Token'] = opts.token;
	if (opts.embed) headers['X-SM-Embed-Key'] = PUBLIC_EMBED_KEY;

	const res = await fetchFn(`${API_BASE}${path}`, {
		method,
		headers,
		body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
	});

	const text = await res.text();
	const json = text ? JSON.parse(text) : null;

	if (!res.ok) {
		const code = json?.code ?? 'error';
		const message = json?.message ?? `Request failed (${res.status})`;
		throw new ApiError(res.status, code, message);
	}
	return { data: json as T, res };
}

/* ── Public ── */
export const getConfig = (f: Fetch) => request<PublicConfig>(f, 'GET', '/config').then((r) => r.data);

export const getServices = (f: Fetch, token?: string) =>
	request<Service[]>(f, 'GET', '/services', { token }).then((r) => r.data);

export const getAvailability = (f: Fetch, date: string) =>
	request<Availability>(f, 'GET', `/availability?date=${encodeURIComponent(date)}`).then((r) => r.data);

export const submitBooking = (f: Fetch, body: Record<string, unknown>) =>
	request<Booking>(f, 'POST', '/bookings', { body, embed: true }).then((r) => r.data);

/* ── Auth ── */
export const login = (f: Fetch, username: string, password: string) =>
	request<{ access: string; refresh: string; user: { id: number; name: string; email: string }; expires_in: number }>(
		f,
		'POST',
		'/auth/login',
		{ body: { username, password } }
	).then((r) => r.data);

export const refresh = (f: Fetch, refreshToken: string) =>
	request<{ access: string; expires_in: number }>(f, 'POST', '/auth/refresh', {
		body: { refresh: refreshToken }
	}).then((r) => r.data);

/* ── Admin: bookings ── */
export interface BookingQuery {
	page?: number;
	per_page?: number;
	search?: string;
	status?: string;
	from?: string;
	to?: string;
	orderby?: string;
	order?: 'ASC' | 'DESC';
}

export async function listBookings(
	f: Fetch,
	token: string,
	q: BookingQuery = {}
): Promise<Paginated<Booking>> {
	const params = new URLSearchParams();
	for (const [k, v] of Object.entries(q)) {
		if (v !== undefined && v !== '' && v !== null) params.set(k, String(v));
	}
	const { data, res } = await request<Booking[]>(f, 'GET', `/bookings?${params.toString()}`, { token });
	return {
		items: data,
		total: Number(res.headers.get('X-WP-Total') ?? data.length),
		totalPages: Number(res.headers.get('X-WP-TotalPages') ?? 1)
	};
}

export const createBooking = (f: Fetch, token: string, body: Record<string, unknown>) =>
	request<Booking>(f, 'POST', '/bookings', { token, body }).then((r) => r.data);

export const updateBooking = (f: Fetch, token: string, id: number, body: Record<string, unknown>) =>
	request<Booking>(f, 'PUT', `/bookings/${id}`, { token, body }).then((r) => r.data);

export const deleteBooking = (f: Fetch, token: string, id: number) =>
	request<{ deleted: boolean }>(f, 'DELETE', `/bookings/${id}`, { token }).then((r) => r.data);

/* ── Admin: services ── */
export const createService = (f: Fetch, token: string, body: Record<string, unknown>) =>
	request<Service>(f, 'POST', '/services', { token, body }).then((r) => r.data);

export const updateService = (f: Fetch, token: string, id: number, body: Record<string, unknown>) =>
	request<Service>(f, 'PUT', `/services/${id}`, { token, body }).then((r) => r.data);

export const deleteService = (f: Fetch, token: string, id: number) =>
	request<{ deleted: boolean }>(f, 'DELETE', `/services/${id}`, { token }).then((r) => r.data);

/* ── Admin: blocked slots ── */
export const listBlocked = (f: Fetch, token: string, from?: string, to?: string) => {
	const p = new URLSearchParams();
	if (from) p.set('from', from);
	if (to) p.set('to', to);
	return request<BlockedSlot[]>(f, 'GET', `/blocked-slots?${p.toString()}`, { token }).then((r) => r.data);
};

export const createBlocked = (f: Fetch, token: string, body: Record<string, unknown>) =>
	request<BlockedSlot>(f, 'POST', '/blocked-slots', { token, body }).then((r) => r.data);

export const deleteBlocked = (f: Fetch, token: string, id: number) =>
	request<{ deleted: boolean }>(f, 'DELETE', `/blocked-slots/${id}`, { token }).then((r) => r.data);

/* ── Admin: SMS gateway ── */
export const markServiced = (f: Fetch, token: string, id: number) =>
	request<{ ok: boolean; booking: Booking }>(f, 'POST', `/bookings/${id}/serviced`, { token }).then((r) => r.data);

export const listDevices = (f: Fetch, token: string) =>
	request<SmsDevice[]>(f, 'GET', '/sms/devices', { token }).then((r) => r.data);

export const createDevice = (f: Fetch, token: string, body: Record<string, unknown>) =>
	request<NewDevice>(f, 'POST', '/sms/devices', { token, body }).then((r) => r.data);

export const deleteDevice = (f: Fetch, token: string, id: number) =>
	request<{ deleted: boolean }>(f, 'DELETE', `/sms/devices/${id}`, { token }).then((r) => r.data);

export async function listSmsLog(f: Fetch, token: string, page = 1): Promise<Paginated<SmsLogEntry>> {
	const { data, res } = await request<SmsLogEntry[]>(f, 'GET', `/sms/log?page=${page}&per_page=30`, { token });
	return {
		items: data,
		total: Number(res.headers.get('X-WP-Total') ?? data.length),
		totalPages: Number(res.headers.get('X-WP-TotalPages') ?? 1)
	};
}

export const requeueSms = (f: Fetch, token: string, id: number) =>
	request<{ ok: boolean }>(f, 'POST', `/sms/log/${id}/requeue`, { token }).then((r) => r.data);

/* ── Admin: settings ── */
export const getSettings = (f: Fetch, token: string) =>
	request<Record<string, unknown>>(f, 'GET', '/settings', { token }).then((r) => r.data);

export const updateSettings = (f: Fetch, token: string, body: Record<string, unknown>) =>
	request<Record<string, unknown>>(f, 'PUT', '/settings', { token, body }).then((r) => r.data);
