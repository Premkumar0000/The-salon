import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getSettings, updateSettings, ApiError } from '$lib/api';
import { PUBLIC_WP_API_URL } from '$env/static/public';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	try {
		const settings = await getSettings(fetch, locals.accessToken!);
		return { settings, embedOrigin: url.origin, apiUrl: PUBLIC_WP_API_URL };
	} catch (e) {
		if (e instanceof ApiError) throw error(e.status, e.message);
		throw error(500, 'Failed to load settings.');
	}
};

export const actions: Actions = {
	save: async ({ request, locals, fetch }) => {
		const token = locals.accessToken!;
		const f = await request.formData();
		const body: Record<string, unknown> = {
			business_name: String(f.get('business_name') ?? ''),
			business_email: String(f.get('business_email') ?? ''),
			business_phone: String(f.get('business_phone') ?? ''),
			business_address: String(f.get('business_address') ?? ''),
			currency: String(f.get('currency') ?? 'Rs.'),
			timezone: String(f.get('timezone') ?? 'Asia/Kolkata'),
			logo_url: String(f.get('logo_url') ?? ''),
			day_start: String(f.get('day_start') ?? '09:00'),
			day_end: String(f.get('day_end') ?? '20:00'),
			slot_minutes: Number(f.get('slot_minutes') ?? 30),
			allowed_origins: String(f.get('allowed_origins') ?? '')
				.split('\n')
				.map((s) => s.trim())
				.filter(Boolean),
			sms: {
				enabled: f.get('sms_enabled') === 'on',
				provider: String(f.get('sms_provider') ?? 'device'),
				sender_id: String(f.get('sms_sender_id') ?? ''),
				api_key: String(f.get('sms_api_key') ?? ''), // blank = keep existing
				templates: {
					confirmation: String(f.get('tpl_confirmation') ?? ''),
					thank_you: String(f.get('tpl_thank_you') ?? '')
				}
			}
		};
		try {
			await updateSettings(fetch, token, body);
			return { ok: true };
		} catch (e) {
			return fail(400, { error: e instanceof ApiError ? e.message : 'Could not save settings.' });
		}
	}
};
