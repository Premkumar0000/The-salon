<script lang="ts">
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	const s = data.settings as Record<string, any>;
	const sms = (s.sms ?? {}) as Record<string, any>;

	const embedSnippet = `<iframe
  src="${data.embedOrigin}/embed"
  style="width:100%;max-width:1180px;height:1100px;border:0;"
  title="Book an appointment"
  loading="lazy"></iframe>`;

	let copied = $state(false);
	function copy() {
		navigator.clipboard.writeText(embedSnippet).then(() => {
			copied = true;
			setTimeout(() => (copied = false), 1600);
		});
	}
</script>

<svelte:head><title>Settings · The Device</title></svelte:head>

<div class="head"><h1>Settings</h1></div>
{#if form?.ok}<div class="ok">Settings saved.</div>{/if}
{#if form?.error}<div class="alert">{form.error}</div>{/if}

<form method="POST" action="?/save" use:enhance class="grid">
	<section class="card">
		<div class="card-head"><h3>Business information</h3></div>
		<div class="card-body">
			<div class="field"><label for="bn">Business name</label><input id="bn" class="input" name="business_name" value={s.business_name ?? ''} /></div>
			<div class="two">
				<div class="field"><label for="be">Email</label><input id="be" class="input" type="email" name="business_email" value={s.business_email ?? ''} /></div>
				<div class="field"><label for="bp">Phone</label><input id="bp" class="input" name="business_phone" value={s.business_phone ?? ''} /></div>
			</div>
			<div class="field"><label for="ba">Address</label><textarea id="ba" class="textarea" name="business_address">{s.business_address ?? ''}</textarea></div>
			<div class="field"><label for="lg">Logo URL</label><input id="lg" class="input" name="logo_url" value={s.logo_url ?? ''} placeholder="https://…/logo.png" />
				<p class="hint">Paste a hosted image URL. (Direct upload can be added later.)</p></div>
		</div>
	</section>

	<section class="card">
		<div class="card-head"><h3>Booking hours</h3></div>
		<div class="card-body">
			<div class="two">
				<div class="field"><label for="ds">Day start</label><input id="ds" class="input" type="time" name="day_start" value={s.day_start ?? '09:00'} /></div>
				<div class="field"><label for="de">Day end</label><input id="de" class="input" type="time" name="day_end" value={s.day_end ?? '20:00'} /></div>
			</div>
			<div class="two">
				<div class="field"><label for="sm">Slot length (min)</label><input id="sm" class="input" type="number" min="5" step="5" name="slot_minutes" value={s.slot_minutes ?? 30} /></div>
				<div class="field"><label for="cur">Currency</label><input id="cur" class="input" name="currency" value={s.currency ?? 'Rs.'} /></div>
			</div>
			<div class="field"><label for="tz">Timezone</label><input id="tz" class="input" name="timezone" value={s.timezone ?? 'Asia/Kolkata'} /></div>
		</div>
	</section>

	<section class="card">
		<div class="card-head"><h3>SMS gateway</h3></div>
		<div class="card-body">
			<label class="check"><input type="checkbox" name="sms_enabled" checked={!!sms.enabled} /> Enable SMS notifications</label>
			<div class="two" style="margin-top:14px">
				<div class="field"><label for="sp">Provider</label>
					<select id="sp" class="select" name="sms_provider" value={sms.provider ?? 'device'}>
						<option value="device">Android device gateway</option>
						<option value="cloud">Cloud SMS API</option>
					</select></div>
				<div class="field"><label for="si">Sender ID</label><input id="si" class="input" name="sms_sender_id" value={sms.sender_id ?? ''} /></div>
			</div>
			<div class="field"><label for="sk">API key (cloud provider only)</label>
				<input id="sk" class="input" type="password" name="sms_api_key" placeholder={sms.api_key_set ? '•••••••• (saved — leave blank to keep)' : 'Enter API key'} />
				<p class="hint">Stored securely server-side. Leave blank to keep the existing key. Not needed for the Android device gateway.</p></div>
		</div>
	</section>

	<section class="card">
		<div class="card-head"><h3>Message templates</h3></div>
		<div class="card-body">
			<div class="field"><label for="tc">Booking confirmation SMS</label>
				<textarea id="tc" class="textarea" name="tpl_confirmation">{sms.templates?.confirmation ?? ''}</textarea>
				<p class="hint">Sent immediately when a customer submits the form.</p></div>
			<div class="field"><label for="tt">Thank-you SMS</label>
				<textarea id="tt" class="textarea" name="tpl_thank_you">{sms.templates?.thank_you ?? ''}</textarea>
				<p class="hint">Sent when you tick “Serviced” for a booking in Entries.</p></div>
			<div class="placeholders">
				Placeholders: <code>{'{name}'}</code> <code>{'{first}'}</code> <code>{'{business}'}</code> <code>{'{date}'}</code> <code>{'{time}'}</code> <code>{'{services}'}</code> <code>{'{currency}'}</code> <code>{'{total}'}</code> <code>{'{phone}'}</code>
			</div>
		</div>
	</section>

	<section class="card">
		<div class="card-head"><h3>Embed security</h3></div>
		<div class="card-body">
			<div class="field"><label for="ao">Allowed origins (one per line)</label>
				<textarea id="ao" class="textarea" name="allowed_origins" placeholder="https://clientsite.com">{(s.allowed_origins ?? []).join('\n')}</textarea>
				<p class="hint">Restrict which websites may submit the booking form. Leave empty to allow any origin (dev only).</p></div>
		</div>
	</section>

	<div class="savebar">
		<button class="btn btn-primary">Save settings</button>
	</div>
</form>

<section class="card" style="margin-top:20px">
	<div class="card-head"><h3>Embeddable booking form</h3></div>
	<div class="card-body">
		<p class="muted" style="margin-top:0">Paste this snippet into any website to show the booking form. Submissions flow straight into this dashboard.</p>
		<pre class="snippet">{embedSnippet}</pre>
		<div class="row">
			<button type="button" class="btn btn-ghost btn-sm" onclick={copy}>{copied ? 'Copied ✓' : 'Copy code'}</button>
			<a class="btn btn-ghost btn-sm" href="/embed" target="_blank" rel="noopener">Preview form ↗</a>
		</div>
	</div>
</section>

<style>
	.head { margin-bottom: 20px; } h1 { font-size: 24px; }
	.ok { background: var(--ok-bg); color: var(--ok); padding: 12px 14px; border-radius: 10px; margin-bottom: 16px; }
	.alert { background: var(--danger-bg); color: var(--danger); padding: 12px 14px; border-radius: 10px; margin-bottom: 16px; }
	.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; align-items: start; }
	.two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
	.check { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 500; }
	.savebar { grid-column: 1 / -1; display: flex; justify-content: flex-end; }
	.snippet { background: var(--ink); color: #e8eaf2; padding: 16px; border-radius: 10px; font-size: 13px;
		overflow-x: auto; white-space: pre; }
	.placeholders { font-size: 12.5px; color: var(--muted); line-height: 2; }
	.placeholders code { background: var(--surface-3); padding: 2px 6px; border-radius: 5px; color: var(--ink-2); }
	@media (max-width: 820px) { .grid { grid-template-columns: 1fr; } }
</style>
