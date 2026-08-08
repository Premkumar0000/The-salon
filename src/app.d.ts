// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Locals {
			/** Current admin user, if a valid session cookie is present. */
			user: { id: number; name: string; email: string } | null;
			/** Access token for calling the WP API server-side. */
			accessToken: string | null;
		}
	}
}

export {};
