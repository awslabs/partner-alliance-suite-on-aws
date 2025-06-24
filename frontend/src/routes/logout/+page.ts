import { browser } from '$app/environment';
import { authActions } from '$lib/stores/auth';

export const load = async () => {
  if (browser) {
    // Déconnecter l'utilisateur - Cognito gérera la redirection
    await authActions.signOut();
  }
  
  // Pas de redirection ici - Cognito s'en charge
  return {};
};