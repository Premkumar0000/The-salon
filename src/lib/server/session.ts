/**
 * Session cookie helpers. Tokens live in httpOnly cookies so browser JS can
 * never read them (XSS-safe). The dashboard's server load functions read the
 * access token from here and call the WP API with it.
 */
import type { Cookies } from '@sveltejs/kit';

const ACCESS = 'sm_access';
const REFRESH = 'sm_refresh';
const USER = 'sm_user';

const base = {
	path: '/',
	httpOnly: true,
	sameSite: 'lax' as const,
	secure: process.env.NODE_ENV === 'production'
};

export interface SessionUser {
	id: number;
	name: string;
	email: string;
}

export function setSession(
	cookies: Cookies,
	access: string,
	refresh: string,
	user: SessionUser
): void {
	cookies.set(ACCESS, access, { ...base, maxAge: 60 * 60 });
	cookies.set(REFRESH, refresh, { ...base, maxAge: 60 * 60 * 24 * 14 });
	cookies.set(USER, JSON.stringify(user), { ...base, maxAge: 60 * 60 * 24 * 14 });
}

export function setAccess(cookies: Cookies, access: string): void {
	cookies.set(ACCESS, access, { ...base, maxAge: 60 * 60 });
}

export function clearSession(cookies: Cookies): void {
	for (const name of [ACCESS, REFRESH, USER]) cookies.delete(name, { path: '/' });
}

export function readSession(cookies: Cookies): {
	access: string | null;
	refresh: string | null;
	user: SessionUser | null;
} {
	const access = cookies.get(ACCESS) ?? null;
	const refresh = cookies.get(REFRESH) ?? null;
	const rawUser = cookies.get(USER);
	let user: SessionUser | null = null;
	if (rawUser) {
		try {
			user = JSON.parse(rawUser) as SessionUser;
		} catch {
			user = null;
		}
	}
	return { access, refresh, user };
}

/** Decode a JWT payload without verifying (server only needs `exp`). */
export function jwtExp(token: string): number {
	try {
		const payload = token.split('.')[1];
		const json = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
		return Number(json.exp ?? 0);
	} catch {
		return 0;
	}
}

/** True if the token is missing or within 60s of expiry. */
export function isExpiring(token: string | null): boolean {
	if (!token) return true;
	return jwtExp(token) - Math.floor(Date.now() / 1000) < 60;
}
