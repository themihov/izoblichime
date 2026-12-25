<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';
	import { formatCurrency, formatDate } from '$lib/formatting';

	let { data }: { data: PageData } = $props();
	const contract = $derived(data.contract);
	const title = $derived(contract.title || contract.procurement_number || 'Договор');

	const CATEGORIES: Record<string, string> = {
		goods: 'Доставки',
		services: 'Услуги',
		works: 'Строителство'
	};

	const rows = $derived(
		[
			{ label: 'Дата', value: contract.contract_date ? formatDate(contract.contract_date) : null },
			{
				label: 'Категория',
				value: contract.procurement_category
					? (CATEGORIES[contract.procurement_category] ?? contract.procurement_category)
					: null
			},
			{ label: 'Брой оферти', value: contract.bid_count?.toString() ?? null },
			{ label: 'Процедура', value: contract.procurement_method },
			{
				label: 'ЕС финансиране',
				value: contract.eu_funded == null ? null : contract.eu_funded ? 'Да' : 'Не'
			},
			{ label: 'Номер на поръчка', value: contract.procurement_number },
			{ label: 'OCID', value: contract.ocid },
			{
				label: 'Източник',
				value: contract.data_source === 'ocds' ? 'ЦАИС ЕОП (OCDS)' : 'ЦАИС ЕОП (архив 2020–2023)'
			}
		].filter((r) => r.value)
	);
</script>

<svelte:head>
	<title>{title} — изобличи.ме</title>
</svelte:head>

{#snippet party(label: string, name: string | null, href: string | null)}
	<div class="flex-1 py-6 md:px-6 md:first:pl-0">
		<p class="mb-2 font-mono text-[10px] tracking-widest text-base-content/50 uppercase">{label}</p>
		{#if href}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved by the caller -->
			<a {href} class="font-medium transition-colors hover:text-[#B85C38]">{name ?? '—'} →</a>
		{:else}
			<span class="font-medium">{name ?? '—'}</span>
		{/if}
	</div>
{/snippet}

<nav
	class="flex items-center gap-2 border-b border-base-content/15 py-3 font-mono text-xs text-base-content/40"
>
	<a href={resolve('/')} class="hover:text-base-content">Начало</a>
	<span>/</span>
	<a href={resolve('/contracts')} class="hover:text-base-content">Договори</a>
	<span>/</span>
	<span class="truncate text-base-content/60">{title}</span>
</nav>

<section class="border-b border-base-content/15 py-10 md:py-14">
	<p class="mb-3 font-mono text-[10px] tracking-[.22em] text-base-content/40 uppercase">
		Договор{contract.year ? ` · ${contract.year}` : ''}
	</p>
	<h1
		class="mb-6 max-w-4xl text-[clamp(20px,3vw,32px)] leading-tight font-black tracking-tight"
		style="font-family:'Playfair Display',Georgia,serif"
	>
		{title}
	</h1>
	<p
		class="text-3xl font-black tracking-tight text-[#B85C38]"
		style="font-family:'Playfair Display',Georgia,serif"
	>
		{formatCurrency(contract.contract_value, contract.currency)}
	</p>
</section>

<div
	class="flex flex-col divide-y divide-base-content/15 border-b border-base-content/15 md:flex-row md:divide-x md:divide-y-0"
>
	{@render party(
		'Възложител',
		contract.buyer_name,
		contract.buyer_eik ? resolve(`/buyers/${contract.buyer_eik}`) : null
	)}
	{@render party(
		'Изпълнител',
		contract.supplier_name,
		contract.supplier_eik ? resolve(`/suppliers/${contract.supplier_eik}`) : null
	)}
</div>

<dl class="mb-12 divide-y divide-base-content/15 border-b border-base-content/15">
	{#each rows as row (row.label)}
		<div class="flex items-baseline gap-4 py-4">
			<dt class="w-36 shrink-0 font-mono text-[10px] tracking-wider text-base-content/50 uppercase">
				{row.label}
			</dt>
			<dd class="text-sm break-words text-base-content/80">{row.value}</dd>
		</div>
	{/each}
</dl>
