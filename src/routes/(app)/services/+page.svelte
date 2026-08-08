<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Service } from '$lib/types';
	let { data, form } = $props();
	const currency = 'Rs.';

	let modalOpen = $state(false);
	let editing = $state<Service | null>(null);
	let name = $state(''); let duration = $state(30); let price = $state(0);
	let status = $state('active'); let sort = $state(0);

	function openAdd() {
		editing = null; name = ''; duration = 30; price = 0; status = 'active'; sort = data.services.length;
		modalOpen = true;
	}
	function openEdit(s: Service) {
		editing = s; name = s.name; duration = s.duration_min; price = s.price; status = s.status; sort = s.sort_order;
		modalOpen = true;
	}
	$effect(() => { if (form?.ok) modalOpen = false; });
</script>

<svelte:head><title>Services · The Device</title></svelte:head>

<div class="head">
	<div><h1>Services</h1><p class="muted" style="margin:4px 0 0">These appear automatically in the booking form.</p></div>
	<button class="btn btn-primary" onclick={openAdd}><i class="fa-solid fa-plus"></i> Add Service</button>
</div>

{#if form?.error}<div class="alert">{form.error}</div>{/if}

<div class="cards">
	{#each data.services as s (s.id)}
		<div class="card svc">
			<div class="card-body">
				<div class="spread">
					<h3>{s.name}</h3>
					<span class="badge {s.status === 'active' ? 'badge-completed' : 'badge-no_show'}">{s.status}</span>
				</div>
				<div class="meta">
					<span><i class="fa-regular fa-clock"></i> {s.duration_min} min</span>
					<span class="price">{currency} {s.price.toFixed(2)}</span>
				</div>
				<div class="row" style="margin-top:14px">
					<button class="btn btn-ghost btn-sm" onclick={() => openEdit(s)}>Edit</button>
					<form method="POST" action="?/delete" use:enhance style="display:inline">
						<input type="hidden" name="id" value={s.id} />
						<button class="btn btn-danger btn-sm" onclick={(e) => { if (!confirm(`Delete “${s.name}”?`)) e.preventDefault(); }}>Delete</button>
					</form>
				</div>
			</div>
		</div>
	{:else}
		<div class="card"><div class="card-body muted" style="text-align:center;padding:40px">No services yet. Add your first one.</div></div>
	{/each}
</div>

{#if modalOpen}
	<div class="overlay" onclick={(e) => { if (e.target === e.currentTarget) modalOpen = false; }} role="presentation">
		<div class="modal card">
			<div class="card-head"><h3>{editing ? 'Edit Service' : 'Add Service'}</h3><button class="x" onclick={() => (modalOpen = false)} aria-label="Close">✕</button></div>
			<form method="POST" action="?/save" use:enhance class="card-body">
				{#if editing}<input type="hidden" name="id" value={editing.id} />{/if}
				<div class="field"><label for="n">Service name</label><input id="n" class="input" name="name" bind:value={name} required /></div>
				<div class="two">
					<div class="field"><label for="d">Duration (min)</label><input id="d" class="input" type="number" min="1" name="duration_min" bind:value={duration} required /></div>
					<div class="field"><label for="p">Price ({currency})</label><input id="p" class="input" type="number" min="0" step="0.01" name="price" bind:value={price} required /></div>
				</div>
				<div class="two">
					<div class="field"><label for="st">Status</label><select id="st" class="select" name="status" bind:value={status}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
					<div class="field"><label for="so">Sort order</label><input id="so" class="input" type="number" name="sort_order" bind:value={sort} /></div>
				</div>
				<div class="row" style="justify-content:flex-end">
					<button type="button" class="btn btn-ghost" onclick={() => (modalOpen = false)}>Cancel</button>
					<button class="btn btn-primary">{editing ? 'Save' : 'Add service'}</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<style>
	.head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
	h1 { font-size: 24px; }
	.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
	.svc h3 { font-size: 16px; }
	.meta { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; color: var(--muted); font-size: 14px; }
	.price { color: var(--brand-700); font-weight: 700; font-size: 16px; }
	.alert { background: var(--danger-bg); color: var(--danger); padding: 12px 14px; border-radius: 10px; margin-bottom: 16px; }
	.overlay { position: fixed; inset: 0; background: rgba(20,24,40,.45); display: grid; place-items: center; padding: 20px; z-index: 50; }
	.modal { width: 100%; max-width: 480px; }
	.x { background: none; border: none; font-size: 16px; cursor: pointer; color: var(--muted); }
	.two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
	@media (max-width: 560px) { .two { grid-template-columns: 1fr; } }
</style>
