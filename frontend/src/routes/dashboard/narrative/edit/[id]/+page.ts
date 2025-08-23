import type { PageLoad } from './$types';

// Cette fonction est exécutée côté serveur et côté client
export const load: PageLoad = async ({ params }) => {
  return {
    narrativeId: params.id
  };
};