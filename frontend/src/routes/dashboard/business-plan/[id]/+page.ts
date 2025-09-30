import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
  // Redirection automatique vers la section SWOT
  throw redirect(302, `/dashboard/business-plan/${params.id}/swot`);
};