<script lang="ts">
	import { enhance } from '$app/forms';
	let { form } = $props();
	let loading = $state(false);
</script>

<svelte:head><title>Sign in · The Device</title></svelte:head>

<div class="wrap">
	<div class="card login">
		<div class="brand">
			<div class="logo"><i class="fa-solid fa-wand-magic-sparkles"></i></div>
			<div>
				<h1>The Device</h1>
				<p class="muted">Salon management dashboard</p>
			</div>
		</div>

		{#if form?.error}
			<div class="alert">{form.error}</div>
		{/if}

		<form
			method="POST"
			use:enhance={() => {
				loading = true;
				return async ({ update }) => {
					await update();
					loading = false;
				};
			}}
		>
			<div class="field">
				<label for="u">Username</label>
				<input id="u" class="input" name="username" value={form?.username ?? ''} autocomplete="username" required />
			</div>
			<div class="field">
				<label for="p">Password</label>
				<input id="p" class="input" name="password" type="password" autocomplete="current-password" required />
			</div>
			<button class="btn btn-primary" style="width:100%" disabled={loading}>
				{loading ? 'Signing in…' : 'Sign in'}
			</button>
		</form>
		<p class="hint" style="text-align:center;margin-top:16px">
			Use your WordPress admin account for this salon.
		</p>
	</div>
</div>

<style>
	.wrap { min-height: 100vh; display: grid; place-items: center; padding: 24px;
		background: radial-gradient(1200px 500px at 50% -10%, var(--brand-050), var(--surface-2)); }
	.login { width: 100%; max-width: 400px; padding: 32px; }
	.brand { display: flex; align-items: center; gap: 14px; margin-bottom: 24px; }
	.logo { width: 46px; height: 46px; border-radius: 12px; background: var(--brand); color: #fff;
		display: grid; place-items: center; font-size: 22px; box-shadow: var(--shadow); }
	.brand h1 { font-size: 20px; }
	.brand p { margin: 2px 0 0; font-size: 13px; }
	.alert { background: var(--danger-bg); color: var(--danger); padding: 11px 14px; border-radius: 10px;
		font-size: 14px; margin-bottom: 16px; }
</style>
