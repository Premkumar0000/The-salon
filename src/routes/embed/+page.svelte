<script lang="ts">
	import { getAvailability, submitBooking, ApiError } from '$lib/api';
	import type { Service, Slot } from '$lib/types';

	let { data } = $props();
	const services: Service[] = data.services ?? [];
	const currency = data.config?.currency ?? 'Rs.';

	// Form state
	let fullName = $state('');
	let phone = $state('');
	let selected = $state<Set<number>>(new Set());
	let specialRequests = $state('');
	let honeypot = $state(''); // hidden anti-bot field
	let date = $state(todayISO());
	let time = $state('');

	// Availability
	let slots = $state<Slot[]>([]);
	let dayStatus = $state('available');
	let loadingSlots = $state(false);

	// Submission
	let submitting = $state(false);
	let success = $state(false);
	let errorMsg = $state('');

	function todayISO(): string {
		const d = new Date();
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	}

	function to12h(hhmm: string): string {
		const [h, m] = hhmm.split(':').map(Number);
		const ap = h >= 12 ? 'PM' : 'AM';
		const hr = h % 12 === 0 ? 12 : h % 12;
		return `${hr}:${String(m).padStart(2, '0')} ${ap}`;
	}

	const total = $derived(
		services.filter((s) => selected.has(s.id)).reduce((sum, s) => sum + s.price, 0)
	);
	const prettyDate = $derived(
		date ? new Date(date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : ''
	);

	function toggle(id: number) {
		const next = new Set(selected);
		next.has(id) ? next.delete(id) : next.add(id);
		selected = next;
	}

	async function loadSlots() {
		if (!date) return;
		loadingSlots = true;
		time = '';
		try {
			const av = await getAvailability(fetch, date);
			slots = av.slots;
			dayStatus = av.day_status;
		} catch {
			slots = [];
		} finally {
			loadingSlots = false;
		}
	}

	// Load whenever the date changes.
	$effect(() => {
		date;
		loadSlots();
	});

	async function submit(e: Event) {
		e.preventDefault();
		errorMsg = '';
		if (!fullName.trim()) return (errorMsg = 'Please enter your full name.');
		if (phone.replace(/\D/g, '').length < 10) return (errorMsg = 'Please enter a valid 10-digit phone number.');
		if (selected.size === 0) return (errorMsg = 'Please select at least one service.');
		if (!date || !time) return (errorMsg = 'Please select a date and time.');

		submitting = true;
		try {
			await submitBooking(fetch, {
				customer_name: fullName.trim(),
				customer_phone: phone.replace(/\D/g, ''),
				booking_date: date,
				booking_time: time,
				service_ids: [...selected],
				special_requests: specialRequests.trim(),
				website: honeypot
			});
			success = true;
		} catch (err) {
			errorMsg = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
			if (err instanceof ApiError && err.status === 409) loadSlots(); // slot taken → refresh
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head><title>Book an appointment</title></svelte:head>

<div class="page">
	{#if success}
		<div class="card done">
			<div class="check">✓</div>
			<h2>Booking confirmed!</h2>
			<p class="muted">Thanks, {fullName.split(' ')[0]}. We’ve received your appointment for<br /><strong>{prettyDate}</strong> at <strong>{to12h(time)}</strong>.</p>
			<button class="btn btn-ghost" onclick={() => location.reload()}>Book another</button>
		</div>
	{:else}
		<form class="grid" onsubmit={submit}>
			<!-- LEFT column -->
			<div class="col">
				<section class="card">
					<div class="card-head"><h3>Your Details</h3></div>
					<div class="card-body">
						<div class="field">
							<label for="name">Full Name <span class="req">*</span></label>
							<input id="name" class="input" bind:value={fullName} placeholder="Enter your full name" required />
						</div>
						<div class="field" style="margin-bottom:0">
							<label for="phone">Phone Number <span class="req">*</span></label>
							<input id="phone" class="input" bind:value={phone} inputmode="numeric" placeholder="10-digit phone number" required />
							<p class="hint">Enter 10 digits without country code</p>
						</div>
						<!-- honeypot: hidden from users, bots fill it -->
						<input class="hp" tabindex="-1" autocomplete="off" bind:value={honeypot} aria-hidden="true" />
					</div>
				</section>

				<section class="card">
					<div class="card-head"><h3>Select Services <span class="req">*</span></h3></div>
					<div class="card-body">
						<p class="muted" style="margin-top:0">Choose one or more services</p>
						<div class="services">
							{#each services as s}
								<button type="button" class="svc" class:sel={selected.has(s.id)} onclick={() => toggle(s.id)}>
									<span class="box">{selected.has(s.id) ? '✓' : ''}</span>
									<span class="svc-name">{s.name}</span>
									<span class="svc-dur">{s.duration_min} min</span>
									<span class="svc-price">{currency} {s.price.toFixed(2)}</span>
								</button>
							{/each}
						</div>
					</div>
				</section>

				<section class="card">
					<div class="card-head"><h3>Special Requests</h3></div>
					<div class="card-body">
						<textarea class="textarea" bind:value={specialRequests} placeholder="Any special requests or notes"></textarea>
					</div>
				</section>
			</div>

			<!-- RIGHT column -->
			<div class="col">
				<section class="card">
					<div class="card-head"><h3>Select Date and Time <span class="req">*</span></h3></div>
					<div class="card-body">
						<div class="datebox">
							<input class="input" type="date" bind:value={date} min={todayISO()} />
							<p class="hint">Selected: {prettyDate}</p>
							<div class="legend">
								<span><i class="dot avail"></i> Available</span>
								<span><i class="dot holiday"></i> Holiday</span>
								<span><i class="dot maint"></i> Maintenance</span>
							</div>
						</div>

						<h4 style="margin:18px 0 12px">Available Time Slots</h4>
						{#if loadingSlots}
							<p class="muted">Loading slots…</p>
						{:else if dayStatus !== 'available'}
							<div class="blocked">This day is marked <strong>{dayStatus}</strong>. Please choose another date.</div>
						{:else if slots.length === 0}
							<p class="muted">No slots available for this date.</p>
						{:else}
							<div class="slots">
								{#each slots as s}
									<button type="button" class="slot" class:sel={time === s.time} disabled={!s.available}
										onclick={() => (time = s.time)}>
										{to12h(s.time)}
									</button>
								{/each}
							</div>
						{/if}
					</div>
				</section>

				{#if selected.size > 0}
					<div class="card summary">
						<div class="spread"><span class="muted">Total</span><strong style="font-size:18px">{currency} {total.toFixed(2)}</strong></div>
					</div>
				{/if}

				{#if errorMsg}<div class="alert">{errorMsg}</div>{/if}

				<button class="btn btn-primary confirm" disabled={submitting}>
					{submitting ? 'Confirming…' : 'Confirm Booking'}
				</button>
			</div>
		</form>
	{/if}
</div>

<style>
	.page { padding: 24px; max-width: 1180px; margin: 0 auto; }
	.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; align-items: start; }
	.col { display: flex; flex-direction: column; gap: 20px; }
	.hp { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }

	.services { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
	.svc { text-align: left; background: var(--surface-2); border: 1.5px solid var(--line);
		border-radius: 12px; padding: 14px; cursor: pointer; display: grid;
		grid-template-columns: auto 1fr; grid-template-areas: "box name" "box meta" "box price";
		gap: 2px 12px; transition: border-color .15s, background .15s; font: inherit; }
	.svc:hover { border-color: var(--brand); }
	.svc.sel { border-color: var(--brand); background: var(--brand-050); }
	.box { grid-area: box; width: 22px; height: 22px; border-radius: 6px; border: 1.5px solid var(--line);
		background: #fff; display: grid; place-items: center; color: #fff; font-size: 13px; align-self: start; }
	.svc.sel .box { background: var(--brand); border-color: var(--brand); }
	.svc-name { grid-area: name; font-weight: 600; color: var(--ink); }
	.svc-dur { grid-area: meta; font-size: 12px; color: var(--muted); }
	.svc-price { grid-area: price; font-weight: 700; color: var(--brand-700); font-size: 14px; }

	.datebox { background: var(--surface-2); border: 1px solid var(--line); border-radius: 12px; padding: 16px; }
	.legend { display: flex; gap: 16px; margin-top: 12px; font-size: 13px; color: var(--ink-2); }
	.legend span { display: inline-flex; align-items: center; gap: 6px; }
	.dot { width: 13px; height: 13px; border-radius: 4px; display: inline-block; border: 1px solid var(--line); }
	.dot.avail { background: #fff; border-color: var(--brand); }
	.dot.holiday { background: #fca5a5; }
	.dot.maint { background: #cbd5e1; }

	.slots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
	.slot { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 11px 6px;
		font: inherit; font-size: 13px; cursor: pointer; color: var(--ink-2); transition: all .12s; }
	.slot:hover:not(:disabled) { border-color: var(--brand); color: var(--brand-700); }
	.slot.sel { background: var(--brand); border-color: var(--brand); color: #fff; font-weight: 600; }
	.slot:disabled { opacity: .35; cursor: not-allowed; text-decoration: line-through; }

	.summary { padding: 16px 18px; }
	.confirm { width: 100%; padding: 15px; font-size: 16px; border-radius: 12px; }
	.alert { background: var(--danger-bg); color: var(--danger); padding: 12px 14px; border-radius: 10px; font-size: 14px; }

	.done { max-width: 460px; margin: 60px auto; text-align: center; padding: 40px 32px; }
	.check { width: 64px; height: 64px; border-radius: 999px; background: var(--ok-bg); color: var(--ok);
		display: grid; place-items: center; font-size: 32px; margin: 0 auto 18px; }
	.done h2 { margin-bottom: 10px; }
	.done p { margin: 0 0 22px; }

	@media (max-width: 820px) {
		.grid { grid-template-columns: 1fr; }
		.slots { grid-template-columns: repeat(3, 1fr); }
	}
	@media (max-width: 440px) {
		.services { grid-template-columns: 1fr; }
		.slots { grid-template-columns: repeat(2, 1fr); }
	}
</style>
