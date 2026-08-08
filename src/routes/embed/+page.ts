import type { PageLoad } from './$types';
import { getConfig, getServices } from '$lib/api';

export const ssr = false; // render client-side so it drops cleanly into an iframe

export const load: PageLoad = async ({ fetch }) => {
	const [config, services] = await Promise.all([
		getConfig(fetch).catch(() => null),
		getServices(fetch).catch(() => [])
	]);
	return { config, services };
};
