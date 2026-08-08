<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SmsDevice, SmsLogEntry, NewDevice } from '$lib/types';
	let { data, form } = $props();

	let addOpen = $state(false);
	let justCreated = $state<NewDevice | null>(null);

	// When a device is created, surface its one-time token.
	$effect(() => {
		if (form?.ok && form?.newDevice) {
			justCreated = form.newDevice as NewDevice;
			addOpen = false;
		}
	});

	function fmt(dt: string | null): string {
		if (!dt) return '—';
		return new Date(dt.replace(' ', 'T') + 'Z').toLocaleString();
	}
</script>

<svelte:head><title>SMS Gateway · The Device</title></svelte:head>

<div class="head">
	<div><h1>SMS Gateway</h1><p class="muted" style="margin:4px 0 0">Register Android phones as SMS senders. Jobs are shared across online devices, capped by each phone’s daily quota.</p></div>
	<button class="btn btn-primary" onclick={() => (addOpen = true)}><i class="fa-solid fa-mobile-screen-button"></i> Add Device</button>
</div>

{#if form?.error}<div class="alert">{form.error}</div>{/if}

{#if justCreated}
	<div class="card token-card">
		<div class="card-body">
			<h3>Device added — copy these into the Android app now</h3>
			<p class="muted">The token is shown <strong>once</strong> and cannot be retrieved again. If you lose it, delete the device and add a new one.</p>
			<div class="kv"><span>Server URL</span><code>{justCreated.api_url}</code></div>
			<div class="kv"><span>Device ID</span><code>{justCreated.device_uuid}</code></div>
			<div class="kv"><span>Token</span><code>{justCreated.token}</code></div>
			<button class="btn btn-ghost btn-sm" onclick={() => (justCreated = null)}>Done</button>
		</div>
	</div>
{/if}

<!-- Devices -->
<div class="card" style="margin-bottom:22px">
	<div class="card-head"><h3>Devices</h3></div>
	<div class="tablewrap">
		<table>
			<thead><tr><th>Device</th><th>Status</th><th>Sent today</th><th>Daily quota</th><th>Remaining</th><th>Last seen</th><th></th></tr></thead>
			<tbody>
				{#each data.devices as d (d.id)}
					<tr>
						<td><strong>{d.label}</strong><br /><span class="muted mono" style="font-size:12px">{d.device_uuid.slice(0, 8)}…</span></td>
						<td><span class="dot {d.status}"></span> {d.status}</td>
						<td class="mono">{d.sent_today}</td>
						<td class="mono">{d.daily_quota}</td>
						<td class="mono">{d.remaining}</td>
						<td class="muted" style="font-size:13px">{fmt(d.last_seen)}</td>
						<td class="right">
							<form method="POST" action="?/deleteDevice" use:enhance style="display:inline">
								<input type="hidden" name="id" value={d.id} />
								<button class="btn btn-danger btn-sm" onclick={(e) => { if (!confirm(`Remove “${d.label}”? Its token stops working immediately.`)) e.preventDefault(); }}>Remove</button>
							</form>
						</td>
					</tr>
				{:else}
					<tr><td colspan="7" class="empty">No devices yet. Add a phone to start sending SMS.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<!-- SMS log -->
<div class="card">
	<div class="card-head"><h3>Message log</h3><span class="muted">{data.log.total} total</span></div>
	<div class="tablewrap">
		<table>
			<thead><tr><th>Type</th><th>To</th><th>Message</th><th>Status</th><th>Sent</th><th></th></tr></thead>
			<tbody>
				{#each data.log.items as m (m.id)}
					<tr>
						<td><span class="type type-{m.type}">{m.type.replace('_', ' ')}</span></td>
						<td class="mono">{m.phone}</td>
						<td class="msg">{m.message}</td>
						<td><span class="badge sms-{m.status}">{m.status}</span></td>
						<td class="muted" style="font-size:13px">{fmt(m.sent_at)}</td>
						<td class="right">
							{#if m.status === 'failed'}
								<form method="POST" action="?/requeue" use:enhance style="display:inline">
									<input type="hidden" name="id" value={m.id} />
									<button class="btn btn-ghost btn-sm">Requeue</button>
								</form>
							{/if}
						</td>
					</tr>
				{:else}
					<tr><td colspan="6" class="empty">No messages yet.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<!-- Add device modal -->
{#if addOpen}
	<div class="overlay" onclick={(e) => { if (e.target === e.currentTarget) addOpen = false; }} role="presentation">
		<div class="modal card">
			<div class="card-head"><h3>Add Android device</h3><button class="x" onclick={() => (addOpen = false)} aria-label="Close">✕</button></div>
			<form method="POST" action="?/addDevice" use:enhance class="card-body">
				<div class="field"><label for="l">Label</label><input id="l" class="input" name="label" placeholder="e.g. Prem’s Redmi" required /></div>
				<div class="field"><label for="q">Daily SMS quota</label><input id="q" class="input" type="number" min="1" name="daily_quota" value="100" /><p class="hint">Free daily SMS this SIM can send. The gateway won’t exceed it.</p></div>
				<div class="row" style="justify-content:flex-end">
					<button type="button" class="btn btn-ghost" onclick={() => (addOpen = false)}>Cancel</button>
					<button class="btn btn-primary">Add device</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<style>
	.head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
	h1 { font-size: 24px; }
	.alert { background: var(--danger-bg); color: var(--danger); padding: 12px 14px; border-radius: 10px; margin-bottom: 16px; }
	.token-card { border-color: var(--brand); background: var(--brand-050); margin-bottom: 22px; }
	.token-card h3 { margin-bottom: 6px; }
	.kv { display: flex; gap: 12px; align-items: center; margin: 10px 0; flex-wrap: wrap; }
	.kv span { width: 110px; color: var(--muted); font-size: 13px; }
	.kv code { background: #fff; border: 1px solid var(--line); padding: 7px 10px; border-radius: 8px; font-size: 13px; user-select: all; word-break: break-all; }
	.tablewrap { overflow-x: auto; }
	table { width: 100%; border-collapse: collapse; }
	th, td { text-align: left; padding: 12px 16px; border-bottom: 1px solid var(--line); font-size: 14px; }
	th { font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); background: var(--surface-2); }
	.right { text-align: right; }
	.empty { text-align: center; color: var(--muted); padding: 30px; }
	.msg { max-width: 380px; color: var(--ink-2); font-size: 13px; }
	.dot { display: inline-block; width: 9px; height: 9px; border-radius: 999px; margin-right: 4px; }
	.dot.online { background: var(--ok); } .dot.offline { background: var(--muted); }
	.type { font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 999px; text-transform: capitalize; }
	.type-confirmation { background: var(--info-bg); color: var(--info); }
	.type-thank_you { background: var(--ok-bg); color: var(--ok); }
	.type-manual { background: var(--surface-3); color: var(--ink-2); }
	.sms-queued { background: var(--warn-bg); color: var(--warn); }
	.sms-sending { background: var(--info-bg); color: var(--info); }
	.sms-sent, .sms-delivered { background: var(--ok-bg); color: var(--ok); }
	.sms-failed { background: var(--danger-bg); color: var(--danger); }
	.overlay { position: fixed; inset: 0; background: rgba(20,24,40,.45); display: grid; place-items: center; padding: 20px; z-index: 50; }
	.modal { width: 100%; max-width: 440px; }
	.x { background: none; border: none; font-size: 16px; cursor: pointer; color: var(--muted); }
</style>
