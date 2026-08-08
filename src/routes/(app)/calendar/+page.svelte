<script lang="ts">
	import { enhance } from '$app/forms';
	import type { BlockedSlot, Booking } from '$lib/types';
	let { data, form } = $props();

	let calMonth = $state(new Date().getMonth());
	let calYear = $state(new Date().getFullYear());
	const monthName = $derived(new Date(calYear, calMonth, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }));

	const blocksByDate = $derived.by(() => {
		const m = new Map<string, BlockedSlot[]>();
		for (const b of data.blocked as BlockedSlot[]) {
			if (!m.has(b.block_date)) m.set(b.block_date, []);
			m.get(b.block_date)!.push(b);
		}
		return m;
	});
	const bookingsByDate = $derived.by(() => {
		const m = new Map<string, Booking[]>();
		for (const b of data.bookings as Booking[]) {
			if (!m.has(b.booking_date)) m.set(b.booking_date, []);
			m.get(b.booking_date)!.push(b);
		}
		return m;
	});

	const calDays = $derived.by(() => {
		const first = new Date(calYear, calMonth, 1);
		const startDow = first.getDay();
		const dim = new Date(calYear, calMonth + 1, 0).getDate();
		const cells: (string | null)[] = [];
		for (let i = 0; i < startDow; i++) cells.push(null);
		for (let d = 1; d <= dim; d++) cells.push(`${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
		return cells;
	});
	function shiftMonth(delta: number) {
		let m = calMonth + delta, y = calYear;
		if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
		calMonth = m; calYear = y;
	}

	let selectedDate = $state('');
	let wholeDay = $state(true);
	function pickDay(day: string) { selectedDate = day; }
	$effect(() => { if (form?.ok) selectedDate = ''; });
</script>

<svelte:head><title>Booking Calendar · The Device</title></svelte:head>

<div class="head"><h1>Booking Calendar</h1></div>
{#if form?.error}<div class="alert">{form.error}</div>{/if}

<div class="layout">
	<div class="card">
		<div class="card-head">
			<button class="btn btn-ghost btn-sm" onclick={() => shiftMonth(-1)}>←</button>
			<h3>{monthName}</h3>
			<button class="btn btn-ghost btn-sm" onclick={() => shiftMonth(1)}>→</button>
		</div>
		<div class="card-body">
			<div class="legend">
				<span><i class="dot book"></i> Bookings</span>
				<span><i class="dot holiday"></i> Holiday</span>
				<span><i class="dot maint"></i> Maintenance/Busy</span>
			</div>
			<div class="cal">
				{#each ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] as d}<div class="cal-dow">{d}</div>{/each}
				{#each calDays as day}
					{#if day === null}
						<div class="cal-cell empty-cell"></div>
					{:else}
						{@const blocks = blocksByDate.get(day) ?? []}
						{@const dayBlock = blocks.find((b) => b.block_time === null)}
						{@const bk = bookingsByDate.get(day) ?? []}
						<button class="cal-cell" class:sel={selectedDate === day} class:blocked={dayBlock} onclick={() => pickDay(day)}>
							<span class="cal-num">{Number(day.split('-')[2])}</span>
							{#if dayBlock}<span class="tag tag-{dayBlock.type}">{dayBlock.type}</span>{/if}
							{#if bk.length}<span class="tag tag-book">{bk.length} booking{bk.length > 1 ? 's' : ''}</span>{/if}
							{#each blocks.filter((b) => b.block_time) as b}<span class="tag tag-slot">⛔ {b.block_time}</span>{/each}
						</button>
					{/if}
				{/each}
			</div>
		</div>
	</div>

	<div class="card side">
		<div class="card-head"><h3>Block time off</h3></div>
		<div class="card-body">
			<form method="POST" action="?/block" use:enhance>
				<div class="field">
					<label for="bd">Date</label>
					<input id="bd" class="input" type="date" name="block_date" bind:value={selectedDate} required />
					<p class="hint">Tip: click a day in the calendar to fill this.</p>
				</div>
				<label class="check"><input type="checkbox" name="whole_day" bind:checked={wholeDay} /> Block the whole day</label>
				{#if !wholeDay}
					<div class="field" style="margin-top:12px"><label for="bt">Time slot</label><input id="bt" class="input" type="time" name="block_time" step="1800" /></div>
				{/if}
				<div class="field" style="margin-top:12px">
					<label for="bty">Type</label>
					<select id="bty" class="select" name="type">
						<option value="holiday">Holiday / Festival</option>
						<option value="vacation">Vacation</option>
						<option value="maintenance">Maintenance</option>
						<option value="busy">Busy</option>
					</select>
				</div>
				<div class="field"><label for="br">Reason (optional)</label><input id="br" class="input" name="reason" placeholder="e.g. Diwali" /></div>
				<button class="btn btn-primary" style="width:100%">Add block</button>
			</form>

			<h4 style="margin:22px 0 10px">Current blocks</h4>
			<div class="blocklist">
				{#each data.blocked as b (b.id)}
					<div class="blockrow">
						<div>
							<strong>{new Date(b.block_date + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</strong>
							{b.block_time ? `· ${b.block_time}` : '· all day'}
							<span class="tag tag-{b.type}" style="margin-left:6px">{b.type}</span>
							{#if b.reason}<div class="muted" style="font-size:12px">{b.reason}</div>{/if}
						</div>
						<form method="POST" action="?/unblock" use:enhance><input type="hidden" name="id" value={b.id} /><button class="btn btn-danger btn-sm">✕</button></form>
					</div>
				{:else}
					<p class="muted" style="font-size:14px">No blocks in this range.</p>
				{/each}
			</div>
		</div>
	</div>
</div>

<style>
	.head { margin-bottom: 20px; } h1 { font-size: 24px; }
	.alert { background: var(--danger-bg); color: var(--danger); padding: 12px 14px; border-radius: 10px; margin-bottom: 16px; }
	.layout { display: grid; grid-template-columns: 1fr 320px; gap: 20px; align-items: start; }
	.legend { display: flex; gap: 16px; margin-bottom: 14px; font-size: 13px; }
	.legend span { display: inline-flex; align-items: center; gap: 6px; }
	.dot { width: 12px; height: 12px; border-radius: 3px; display: inline-block; }
	.dot.book { background: var(--info); } .dot.holiday { background: var(--danger); } .dot.maint { background: #94a3b8; }
	.cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
	.cal-dow { text-align: center; font-size: 12px; font-weight: 600; color: var(--muted); padding: 4px 0; }
	.cal-cell { min-height: 84px; border: 1px solid var(--line); border-radius: 8px; padding: 6px; background: var(--surface);
		display: flex; flex-direction: column; gap: 3px; cursor: pointer; text-align: left; font: inherit; }
	.cal-cell:hover { border-color: var(--brand); }
	.cal-cell.sel { border-color: var(--brand); box-shadow: 0 0 0 2px var(--brand-050); }
	.cal-cell.blocked { background: var(--danger-bg); }
	.empty-cell { background: var(--surface-2); border-style: dashed; cursor: default; }
	.cal-num { font-size: 12px; font-weight: 600; }
	.tag { font-size: 10.5px; font-weight: 600; padding: 1px 5px; border-radius: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.tag-book { background: var(--info-bg); color: var(--info); }
	.tag-holiday { background: var(--danger-bg); color: var(--danger); }
	.tag-vacation { background: #fef3e6; color: var(--warn); }
	.tag-maintenance, .tag-busy { background: var(--surface-3); color: var(--ink-2); }
	.tag-slot { background: #fff0f0; color: var(--danger); }
	.check { display: flex; align-items: center; gap: 8px; font-size: 14px; }
	.blockrow { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
	@media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
</style>
