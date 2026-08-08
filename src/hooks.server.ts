import type { Handle } from '@sveltejs/kit';
import { readSession, setAccess, clearSession, isExpiring } from '$lib/server/session';
import { refresh as refreshApi } from '$lib/api';

/**
 * Hydrate the session on every request. If the access token is expiring but a
 * refresh token is present, silently mint a new access token.
 */
export const handle: Handle = async ({ event, resolve }) => {
	const { access, refresh, user } = readSession(event.cookies);
	let token = access;

	if (isExpiring(token) && refresh) {
		try {
			const r = await refreshApi(event.fetch, refresh);
			token = r.access;
			setAccess(event.cookies, token);
		} catch {
			clearSession(event.cookies);
			token = null;
		}
	}

	event.locals.user = token && user ? user : null;
	event.locals.accessToken = event.locals.user ? token : null;

	return resolve(event);
};
