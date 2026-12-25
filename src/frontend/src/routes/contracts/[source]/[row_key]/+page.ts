import type { PageLoad } from './$types';
import { api } from '$lib/api';
import type { DataSource } from '$lib/api';
import { error } from '@sveltejs/kit';

export const load: PageLoad = async ({ fetch, params }) => {
	if (params.source !== 'legacy' && params.source !== 'ocds') {
		error(404, 'Договорът не е намерен');
	}
	try {
		const contract = await api(fetch).contract(params.source as DataSource, params.row_key);
		return { contract };
	} catch {
		error(404, 'Договорът не е намерен');
	}
};
