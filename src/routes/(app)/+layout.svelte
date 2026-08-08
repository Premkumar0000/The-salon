<script lang="ts">
	import { page } from '$app/stores';
	let { data, children } = $props();

	const nav = [
		{ href: '/entries', label: 'Entries', icon: 'fa-solid fa-calendar-check' },
		{ href: '/services', label: 'Services', icon: 'fa-solid fa-scissors' },
		{ href: '/calendar', label: 'Booking Calendar', icon: 'fa-solid fa-calendar-days' },
		{ href: '/sms', label: 'SMS Gateway', icon: 'fa-solid fa-comment-sms' },
		{ href: '/settings', label: 'Settings', icon: 'fa-solid fa-gear' }
	];

	let mobileOpen = $state(false);
</script>

<div class="shell">
	<aside class="sidebar" class:open={mobileOpen}>
		<div class="brand">
			<div class="logo"><i class="fa-solid fa-wand-magic-sparkles"></i></div>
			<span>The Device</span>
		</div>
		<nav>
			{#each nav as item}
				<a
					href={item.href}
					class="navlink"
					class:active={$page.url.pathname.startsWith(item.href)}
					onclick={() => (mobileOpen = false)}
				>
					<span class="ico"><i class={item.icon}></i></span>{item.label}
				</a>
			{/each}
		</nav>
		<form method="POST" action="/logout" class="signout">
			<div class="who">
				<div class="avatar">{data.user.name?.[0]?.toUpperCase() ?? 'A'}</div>
				<div class="stack" style="min-width:0">
					<strong class="ellipsis">{data.user.name}</strong>
					<span class="muted ellipsis" style="font-size:12px">{data.user.email}</span>
				</div>
			</div>
			<button class="btn btn-ghost btn-sm" style="width:100%">Sign out</button>
		</form>
	</aside>

	<div class="main">
		<header class="topbar">
			<button class="hamburger btn btn-ghost btn-sm" onclick={() => (mobileOpen = !mobileOpen)} aria-label="Menu"><i class="fa-solid fa-bars"></i></button>
			<div class="grow"></div>
		</header>
		<main class="content">
			{@render children()}
		</main>
	</div>
</div>

<style>
	.shell { display: grid; grid-template-columns: 260px 1fr; min-height: 100vh; }
	.sidebar { background: var(--surface); border-right: 1px solid var(--line); padding: 20px 16px;
		display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; }
	.brand { display: flex; align-items: center; gap: 10px; font-weight: 700; color: var(--ink);
		font-size: 17px; padding: 6px 8px 20px; }
	.logo { width: 34px; height: 34px; border-radius: 9px; background: var(--brand); color: #fff;
		display: grid; place-items: center; }
	nav { display: flex; flex-direction: column; gap: 4px; flex: 1; }
	.navlink { display: flex; align-items: center; gap: 11px; padding: 10px 12px; border-radius: 10px;
		color: var(--ink-2); font-weight: 500; }
	.navlink:hover { background: var(--surface-2); text-decoration: none; }
	.navlink.active { background: var(--brand-050); color: var(--brand-700); font-weight: 600; }
	.ico { width: 20px; text-align: center; }
	.signout { border-top: 1px solid var(--line); padding-top: 14px; margin-top: 8px; }
	.who { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
	.avatar { width: 36px; height: 36px; border-radius: 999px; background: var(--brand-050);
		color: var(--brand-700); display: grid; place-items: center; font-weight: 700; flex: none; }
	.ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.main { display: flex; flex-direction: column; min-width: 0; }
	.topbar { height: 56px; display: none; align-items: center; padding: 0 16px;
		border-bottom: 1px solid var(--line); background: var(--surface); position: sticky; top: 0; z-index: 5; }
	.grow { flex: 1; }
	.content { padding: 28px; max-width: 1200px; width: 100%; margin: 0 auto; }

	@media (max-width: 860px) {
		.shell { grid-template-columns: 1fr; }
		.topbar { display: flex; }
		.sidebar { position: fixed; z-index: 20; width: 260px; transform: translateX(-100%);
			transition: transform .2s; box-shadow: var(--shadow); }
		.sidebar.open { transform: translateX(0); }
		.content { padding: 18px; }
	}
	@media (min-width: 861px) { .hamburger { display: none; } }
</style>
