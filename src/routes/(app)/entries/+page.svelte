<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { enhance } from '$app/forms';
	import type { Booking, Service } from '$lib/types';

	let { data, form } = $props();

	const currency = 'Rs.';
	let view = $state<'table' | 'calendar'>('table');

	// Filters (seeded from query)
	let search = $state(data.query.search);
	let status = $state(data.query.status);
	let from = $state(data.query.from);
	let to = $state(data.query.to);

	function applyFilters(extra: Record<string, string | number> = {}) {
		const p = new URLSearchParams($page.url.searchParams);
		const set = (k: string, v: string | number) => {
			if (v === '' || v === undefined || v === null) p.delete(k);
			else p.set(k, String(v));
		};
		set('search', search);
		set('status', status);
		set('from', from);
		set('to', to);
		set('page', 1);
		for (const [k, v] of Object.entries(extra)) set(k, v);
		goto(`?${p.toString()}`, { keepFocus: true, noScroll: true });
	}

	function sortBy(col: string) {
		const cur = data.query.orderby;
		const order = cur === col && data.query.order === 'DESC' ? 'ASC' : 'DESC';
		applyFilters({ orderby: col, order });
	}

	function gotoPage(pg: number) {
		const p = new URLSearchParams($page.url.searchParams);
		p.set('page', String(pg));
		goto(`?${p.toString()}`, { noScroll: true });
	}

	function fmtTime(hhmm: string): string {
		const [h, m] = hhmm.split(':').map(Number);
		const ap = h >= 12 ? 'PM' : 'AM';
		return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${ap}`;
	}
	function fmtDate(iso: string): string {
		return new Date(iso + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
	}

	// ── Modal (add / edit) ──
	let modalOpen = $state(false);
	let editing = $state<Booking | null>(null);
	let mName = $state('');
	let mPhone = $state('');
	let mDate = $state('');
	let mTime = $state('');
	let mStatus = $state('confirmed');
	let mNotes = $state('');
	let mServices = $state<Set<number>>(new Set());

	function openAdd() {
		editing = null;
		mName = ''; mPhone = ''; mDate = ''; mTime = ''; mStatus = 'confirmed'; mNotes = '';
		mServices = new Set();
		modalOpen = true;
	}
	function openEdit(b: Booking) {
		editing = b;
		mName = b.customer_name; mPhone = b.customer_phone; mDate = b.booking_date;
		mTime = b.booking_time; mStatus = b.status; mNotes = b.special_requests ?? '';
		mServices = new Set(b.services.map((s) => s.service_id));
		modalOpen = true;
	}
	function toggleSvc(id: number) {
		const n = new Set(mServices);
		n.has(id) ? n.delete(id) : n.add(id);
		mServices = n;
	}

	// Close modal + refresh on successful action
	$effect(() => {
		if (form?.ok) {
			modalOpen = false;
		}
	});

	// ── Calendar grouping ──
	const byDate = $derived.by(() => {
		const map = new Map<string, Booking[]>();
		for (const b of data.bookings.items) {
			if (!map.has(b.booking_date)) map.set(b.booking_date, []);
			map.get(b.booking_date)!.push(b);
		}
		return map;
	});
	let calMonth = $state(new Date().getMonth());
	let calYear = $state(new Date().getFullYear());
	const monthName = $derived(new Date(calYear, calMonth, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }));
	const calDays = $derived.by(() => {
		const first = new Date(calYear, calMonth, 1);
		const startDow = first.getDay();
		const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
		const cells: (string | null)[] = [];
		for (let i = 0; i < startDow; i++) cells.push(null);
		for (let d = 1; d <= daysInMonth; d++) {
			cells.push(`${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
		}
		return cells;
	});
	function shiftMonth(delta: number) {
		let m = calMonth + delta, y = calYear;
		if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
		calMonth = m; calYear = y;
	}

	const totalPages = $derived(data.bookings.totalPages);
	const curPage = $derived(data.query.page);
</script>

<svelte:head><title>Entries · The Device</title></svelte:head>

<div class="head">
	<div>
		<h1>Entries</h1>
		<p class="muted" style="margin:4px 0 0">{data.bookings.total} booking{data.bookings.total === 1 ? '' : 's'}</p>
	</div>
	<div class="row">
		<div class="toggle">
			<button class:on={view === 'table'} onclick={() => (view = 'table')}>Table</button>
			<button class:on={view === 'calendar'} onclick={() => (view = 'calendar')}>Calendar</button>
		</div>
		<button class="btn btn-primary" onclick={openAdd}><i class="fa-solid fa-plus"></i> Add Entry</button>
	</div>
</div>

<!-- Filters -->
<div class="card" style="margin-bottom:20px">
	<div class="card-body filters">
		<input class="input" placeholder="Search name or phone…" bind:value={search} onkeydown={(e) => e.key === 'Enter' && applyFilters()} />
		<select class="select" bind:value={status} onchange={() => applyFilters()}>
			<option value="">All statuses</option>
			<option value="pending">Pending</option>
			<option value="confirmed">Confirmed</option>
			<option value="completed">Completed</option>
			<option value="cancelled">Cancelled</option>
			<option value="no_show">No show</option>
		</select>
		<input class="input" type="date" bind:value={from} onchange={() => applyFilters()} title="From date" />
		<input class="input" type="date" bind:value={to} onchange={() => applyFilters()} title="To date" />
		<button class="btn btn-primary" onclick={() => applyFilters()}>Filter</button>
		{#if search || status || from || to}
			<button class="btn btn-ghost" onclick={() => { search = ''; status = ''; from = ''; to = ''; applyFilters(); }}>Clear</button>
		{/if}
	</div>
</div>

{#if form?.error}<div class="alert">{form.error}</div>{/if}

{#if view === 'table'}
	<div class="card">
		<div class="tablewrap">
			<table>
				<thead>
					<tr>
						<th class="sortable" onclick={() => sortBy('name')}>Customer</th>
						<th>Phone</th>
						<th>Services</th>
						<th class="sortable" onclick={() => sortBy('booking_date')}>Date & Time</th>
						<th class="sortable" onclick={() => sortBy('total')}>Total</th>
						<th class="sortable" onclick={() => sortBy('status')}>Status</th>
						<th title="Tick when the customer has been serviced — sends them a thank-you SMS">Serviced</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.bookings.items as b (b.id)}
						<tr>
							<td><strong>{b.customer_name}</strong></td>
							<td class="mono">{b.customer_phone}</td>
							<td class="svc-cell">{b.services.map((s) => s.name).join(', ')}</td>
							<td>{fmtDate(b.booking_date)}<br /><span class="muted">{fmtTime(b.booking_time)}</span></td>
							<td class="mono">{currency} {b.total_price.toFixed(2)}</td>
							<td><span class="badge badge-{b.status}">{b.status.replace('_', ' ')}</span></td>
							<td class="serviced-cell">
								{#if b.status === 'completed'}
									<span class="done-tick" title="Serviced — thank-you SMS sent"><i class="fa-solid fa-circle-check"></i> Sent</span>
								{:else}
									<form method="POST" action="?/serviced" use:enhance>
										<input type="hidden" name="id" value={b.id} />
										<label class="tickbox" title="Mark serviced & send thank-you SMS">
											<input type="checkbox" onchange={(e) => { if (confirm(`Mark ${b.customer_name} as serviced and send a thank-you SMS?`)) e.currentTarget.form?.requestSubmit(); else e.currentTarget.checked = false; }} />
										</label>
									</form>
								{/if}
							</td>
							<td class="actions">
								<button class="btn btn-ghost btn-sm" onclick={() => openEdit(b)}>Edit</button>
								<form method="POST" action="?/delete" use:enhance style="display:inline">
									<input type="hidden" name="id" value={b.id} />
									<button class="btn btn-danger btn-sm" onclick={(e) => { if (!confirm('Delete this booking?')) e.preventDefault(); }}>Delete</button>
								</form>
							</td>
						</tr>
					{:else}
						<tr><td colspan="8" class="empty">No bookings found.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>

		{#if totalPages > 1}
			<div class="pager">
				<button class="btn btn-ghost btn-sm" disabled={curPage <= 1} onclick={() => gotoPage(curPage - 1)}>← Prev</button>
				<span class="muted">Page {curPage} of {totalPages}</span>
				<button class="btn btn-ghost btn-sm" disabled={curPage >= totalPages} onclick={() => gotoPage(curPage + 1)}>Next →</button>
			</div>
		{/if}
	</div>
{:else}
	<!-- Calendar view -->
	<div class="card">
		<div class="card-head">
			<button class="btn btn-ghost btn-sm" onclick={() => shiftMonth(-1)}>←</button>
			<h3>{monthName}</h3>
			<button class="btn btn-ghost btn-sm" onclick={() => shiftMonth(1)}>→</button>
		</div>
		<div class="card-body">
			<p class="hint" style="margin-top:0">Showing bookings from the current result set. Use filters (esp. date range) to load a month’s data.</p>
			<div class="cal">
				{#each ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as d}
					<div class="cal-dow">{d}</div>
				{/each}
				{#each calDays as day}
					{#if day === null}
						<div class="cal-cell empty-cell"></div>
					{:else}
						<div class="cal-cell">
							<span class="cal-num">{Number(day.split('-')[2])}</span>
							{#each (byDate.get(day) ?? []).slice(0, 3) as b}
								<button class="cal-ev badge-{b.status}" onclick={() => openEdit(b)} title={b.customer_name}>
									{fmtTime(b.booking_time)} {b.customer_name}
								</button>
							{/each}
							{#if (byDate.get(day) ?? []).length > 3}
								<span class="cal-more">+{(byDate.get(day) ?? []).length - 3} more</span>
							{/if}
						</div>
					{/if}
				{/each}
			</div>
		</div>
	</div>
{/if}

<!-- Add / Edit modal -->
{#if modalOpen}
	<div class="overlay" onclick={(e) => { if (e.target === e.currentTarget) modalOpen = false; }} role="presentation">
		<div class="modal card">
			<div class="card-head">
				<h3>{editing ? 'Edit Booking' : 'Add Booking'}</h3>
				<button class="x" onclick={() => (modalOpen = false)} aria-label="Close">✕</button>
			</div>
			<form method="POST" action={editing ? '?/update' : '?/create'} use:enhance class="card-body">
				{#if editing}<input type="hidden" name="id" value={editing.id} />{/if}
				<div class="two">
					<div class="field"><label for="mn">Full Name</label><input id="mn" class="input" name="customer_name" bind:value={mName} required /></div>
					<div class="field"><label for="mp">Phone</label><input id="mp" class="input" name="customer_phone" bind:value={mPhone} required /></div>
				</div>
				<div class="two">
					<div class="field"><label for="md">Date</label><input id="md" class="input" type="date" name="booking_date" bind:value={mDate} required /></div>
					<div class="field"><label for="mt">Time</label><input id="mt" class="input" type="time" name="booking_time" bind:value={mTime} required /></div>
				</div>
				<div class="field">
					<label for="ms">Status</label>
					<select id="ms" class="select" name="status" bind:value={mStatus}>
						<option value="pending">Pending</option>
						<option value="confirmed">Confirmed</option>
						<option value="completed">Completed</option>
						<option value="cancelled">Cancelled</option>
						<option value="no_show">No show</option>
					</select>
				</div>
				{#if !editing}
					<div class="field">
						<label>Services</label>
						<div class="svc-picker">
							{#each data.services.filter((s: Service) => s.status === 'active') as s}
								<label class="svc-opt" class:sel={mServices.has(s.id)}>
									<input type="checkbox" checked={mServices.has(s.id)} onchange={() => toggleSvc(s.id)} />
									{s.name} · {currency}{s.price.toFixed(0)}
								</label>
							{/each}
						</div>
						<input type="hidden" name="service_ids" value={[...mServices].join(',')} />
					</div>
				{/if}
				<div class="field">
					<label for="mnotes">Special Requests</label>
					<textarea id="mnotes" class="textarea" name="special_requests" bind:value={mNotes}></textarea>
				</div>
				<div class="row" style="justify-content:flex-end">
					<button type="button" class="btn btn-ghost" onclick={() => (modalOpen = false)}>Cancel</button>
					<button class="btn btn-primary">{editing ? 'Save changes' : 'Create booking'}</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<style>
	.head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
	h1 { font-size: 24px; }
	.toggle { display: inline-flex; background: var(--surface-3); border-radius: 10px; padding: 3px; }
	.toggle button { border: none; background: none; font: inherit; font-weight: 600; color: var(--muted);
		padding: 7px 14px; border-radius: 8px; cursor: pointer; }
	.toggle button.on { background: #fff; color: var(--brand-700); box-shadow: var(--shadow-sm); }

	.filters { display: flex; gap: 10px; flex-wrap: wrap; }
	.filters .input, .filters .select { width: auto; flex: 0 1 auto; }
	.filters .input:first-child { flex: 1 1 220px; }

	.tablewrap { overflow-x: auto; }
	table { width: 100%; border-collapse: collapse; }
	th, td { text-align: left; padding: 13px 16px; border-bottom: 1px solid var(--line); font-size: 14px; vertical-align: top; }
	th { font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); background: var(--surface-2); }
	th.sortable { cursor: pointer; user-select: none; }
	th.sortable:hover { color: var(--brand-700); }
	tbody tr:hover { background: var(--surface-2); }
	.svc-cell { max-width: 220px; color: var(--ink-2); }
	.actions { white-space: nowrap; text-align: right; }
	.empty { text-align: center; color: var(--muted); padding: 40px; }
	.serviced-cell { text-align: center; }
	.tickbox input { width: 20px; height: 20px; cursor: pointer; accent-color: var(--brand); }
	.done-tick { font-size: 12px; font-weight: 700; color: var(--ok); }
	.pager { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 16px; }

	.alert { background: var(--danger-bg); color: var(--danger); padding: 12px 14px; border-radius: 10px; margin-bottom: 16px; }

	/* Calendar */
	.cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
	.cal-dow { text-align: center; font-size: 12px; font-weight: 600; color: var(--muted); padding: 6px 0; }
	.cal-cell { min-height: 92px; border: 1px solid var(--line); border-radius: 8px; padding: 6px; background: var(--surface); display: flex; flex-direction: column; gap: 3px; }
	.empty-cell { background: var(--surface-2); border-style: dashed; }
	.cal-num { font-size: 12px; font-weight: 600; color: var(--ink-2); }
	.cal-ev { border: none; font: inherit; font-size: 11px; text-align: left; padding: 2px 5px; border-radius: 5px; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.cal-more { font-size: 11px; color: var(--muted); }

	/* Modal */
	.overlay { position: fixed; inset: 0; background: rgba(20, 24, 40, .45); display: grid; place-items: center; padding: 20px; z-index: 50; }
	.modal { width: 100%; max-width: 540px; max-height: 90vh; overflow-y: auto; }
	.x { background: none; border: none; font-size: 16px; cursor: pointer; color: var(--muted); }
	.two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
	.svc-picker { display: flex; flex-wrap: wrap; gap: 8px; }
	.svc-opt { display: inline-flex; align-items: center; gap: 7px; padding: 8px 12px; border: 1.5px solid var(--line);
		border-radius: 9px; cursor: pointer; font-size: 14px; background: var(--surface-2); }
	.svc-opt.sel { border-color: var(--brand); background: var(--brand-050); }

	@media (max-width: 620px) { .two { grid-template-columns: 1fr; } .cal-cell { min-height: 64px; } }
</style>
