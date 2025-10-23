import { writable, derived, get } from 'svelte/store';
import type { AuthState, User, AuthTokens, AuthEvent, AuthEventData } from '$lib/types/auth.types';

// Mocks temporaires pour SvelteKit
const browser = typeof window !== 'undefined';
const goto = async (url: string) => {
  if (browser) {
    window.location.href = url;
  }
};
import { authService } from '$lib/services/auth.service';
import { logger } from '$lib/utils/logger';
import { _, t } from '$lib/i18n';

// État initial de l'authentification
const initialAuthState: AuthState = {
  isAuthenticated: false,
  isLoading: false,
  user: null,
  tokens: null,
  error: null
};

// Store principal d'authentification
export const authStore = writable<AuthState>(initialAuthState);

// Store pour les événements d'authentification
export const authEvents = writable<AuthEventData | null>(null);

// Clé pour la synchronisation entre onglets
const AUTH_SYNC_KEY = 'aws-partner-alliance-auth-sync';

// Stores dérivés pour un accès facile
export const isAuthenticated = derived(authStore, $auth => $auth.isAuthenticated);
export const currentUser = derived(authStore, $auth => $auth.user);
export const authError = derived(authStore, $auth => $auth.error);
export const isLoading = derived(authStore, $auth => $auth.isLoading);

/**
 * Synchronisation entre onglets via localStorage
 */
const setupTabSynchronization = () => {
  if (!browser) return;

  // Écouter les changements dans les autres onglets
  window.addEventListener('storage', (event) => {
    if (event.key === AUTH_SYNC_KEY && event.newValue) {
      try {
        const syncData = JSON.parse(event.newValue);
        
        switch (syncData.action) {
          case 'signIn':
            authStore.set({
              isAuthenticated: true,
              isLoading: false,
              user: syncData.user,
              tokens: syncData.tokens,
              error: null
            });
            break;
            
          case 'signOut':
            authStore.set({
              ...initialAuthState,
              isLoading: false
            });
            break;
            
          case 'tokenRefresh':
            authStore.update(state => ({
              ...state,
              tokens: syncData.tokens,
              error: null
            }));
            break;
        }
      } catch (error) {
        logger.error('Erreur lors de la synchronisation entre onglets:', error);
      }
    }
  });
};

/**
 * Notifier les autres onglets d'un changement d'état
 */
const notifyOtherTabs = (action: string, data?: any) => {
  if (!browser) return;
  
  try {
    const syncData = {
      action,
      timestamp: Date.now(),
      ...data
    };
    
    localStorage.setItem(AUTH_SYNC_KEY, JSON.stringify(syncData));
    
    // Nettoyer immédiatement pour éviter l'accumulation
    setTimeout(() => {
      localStorage.removeItem(AUTH_SYNC_KEY);
    }, 100);
  } catch (error) {
    logger.error('Erreur lors de la notification aux autres onglets:', error);
  }
};

/**
 * Actions du store d'authentification
 */
export const authActions = {
  /**
   * Initialiser l'authentification au chargement de l'application
   */
  async initialize(): Promise<void> {
    if (!browser) return;

    authStore.update(state => ({ ...state, isLoading: true }));

    try {
      const isAuth = await authService.isAuthenticated();
      
      if (isAuth) {
        const [user, tokens] = await Promise.all([
          authService.getCurrentUser(),
          authService.getTokens()
        ]);

        authStore.set({
          isAuthenticated: true,
          isLoading: false,
          user,
          tokens,
          error: null
        });

        this.emitEvent('signIn', { user, tokens });
        logger.debug('Session restaurée depuis le stockage partagé');
      } else {
        authStore.set({
          ...initialAuthState,
          isLoading: false
        });
      }
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLInitialisatio", error);
      authStore.set({
        ...initialAuthState,
        isLoading: false,
        error: error.message
      });
    }
  },

  /**
   * Connexion utilisateur (redirection vers Cognito)
   */
  async signIn(email?: string, password?: string): Promise<void> {
    authStore.update(state => ({ ...state, isLoading: true, error: null }));

    try {
      // Avec OIDC, on redirige vers Cognito (pas de retour direct)
      await authService.signIn();
      // La suite se passe dans le callback
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaConnexion", error);
      authStore.update(state => ({
        ...state,
        isLoading: false,
        error: error.message
      }));

      this.emitEvent('authError', null, error);
      throw error;
    }
  },

  /**
   * Finaliser la connexion après callback
   */
  async completeSignIn(user: User, tokens: AuthTokens): Promise<void> {
    authStore.set({
      isAuthenticated: true,
      isLoading: false,
      user,
      tokens,
      error: null
    });

    // Notifier les autres onglets
    notifyOtherTabs('signIn', { user, tokens });

    this.emitEvent('signIn', { user, tokens });
  },

  /**
   * Déconnexion utilisateur
   */
  async signOut(): Promise<void> {
    authStore.update(state => ({ ...state, isLoading: true }));

    try {
      await authService.signOut();

      authStore.set({
        ...initialAuthState,
        isLoading: false
      });

      // Notifier les autres onglets
      notifyOtherTabs('signOut');

      this.emitEvent('signOut');

      // Redirection vers la page de connexion
      if (browser) {
        goto('/login');
      }
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaDConnexion", error);
      authStore.update(state => ({
        ...state,
        isLoading: false,
        error: error.message
      }));

      this.emitEvent('authError', null, error);
    }
  },

  /**
   * Rafraîchir les tokens
   */
  async refreshTokens(): Promise<void> {
    const currentState = get(authStore);
    
    if (!currentState.isAuthenticated || !currentState.tokens) {
      return;
    }

    try {
      const tokens = await authService.refreshTokens();

      authStore.update(state => ({
        ...state,
        tokens,
        error: null
      }));

      // Notifier les autres onglets
      notifyOtherTabs('tokenRefresh', { tokens });

      this.emitEvent('tokenRefresh', { tokens });
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDuRafraChissemen", error);
      
      // Si le rafraîchissement échoue, déconnecter l'utilisateur
      await this.signOut();
      this.emitEvent('sessionExpired');
    }
  },

  /**
   * Vérifier et rafraîchir les tokens si nécessaire
   */
  async ensureValidTokens(): Promise<string | null> {
    const currentState = get(authStore);
    
    if (!currentState.isAuthenticated || !currentState.tokens) {
      return null;
    }

    // Vérifier si le token expire dans les 5 prochaines minutes
    const fiveMinutesFromNow = Date.now() + (5 * 60 * 1000);
    
    if (currentState.tokens.expiresAt <= fiveMinutesFromNow) {
      await this.refreshTokens();
      const updatedState = get(authStore);
      return updatedState?.tokens?.accessToken || null;
    }

    return currentState.tokens.accessToken;
  },

  /**
   * Obtenir le token d'accès valide
   */
  async getAccessToken(): Promise<string | null> {
    try {
      return await this.ensureValidTokens();
    } catch (error) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaRCupRation", error);
      return null;
    }
  },

  /**
   * Obtenir l'ID token valide pour l'Identity Pool
   */
  async getIdToken(): Promise<string | null> {
    try {
      const currentState = get(authStore);
      
      if (!currentState.isAuthenticated || !currentState.tokens) {
        return null;
      }

      // Vérifier si le token expire dans les 5 prochaines minutes
      const fiveMinutesFromNow = Date.now() + (5 * 60 * 1000);
      
      if (currentState.tokens.expiresAt <= fiveMinutesFromNow) {
        await this.refreshTokens();
        const updatedState = get(authStore);
        return updatedState?.tokens?.idToken || null;
      }

      return currentState.tokens.idToken;
    } catch (error) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaRCupRation", error);
      return null;
    }
  },

  /**
   * Effacer les erreurs
   */
  clearError(): void {
    authStore.update(state => ({ ...state, error: null }));
  },

  /**
   * Émettre un événement d'authentification
   */
  emitEvent(event: AuthEvent, data?: any, error?: any): void {
    authEvents.set({
      event,
      data,
      error
    });

    // Effacer l'événement après un délai
    setTimeout(() => {
      authEvents.set(null);
    }, 100);
  }
};

/**
 * Hook pour vérifier l'authentification sur les pages protégées
 */
export const requireAuth = () => {
  if (!browser) return;

  const unsubscribe = authStore.subscribe(state => {
    if (!state.isLoading && !state.isAuthenticated) {
      goto('/login');
    }
  });

  return unsubscribe;
};

/**
 * Hook pour rediriger les utilisateurs connectés
 */
export const redirectIfAuthenticated = () => {
  if (!browser) return;

  const unsubscribe = authStore.subscribe(state => {
    if (!state.isLoading && state.isAuthenticated) {
      goto('/dashboard');
    }
  });

  return unsubscribe;
};

// Initialiser l'authentification et la synchronisation au chargement du module
if (browser) {
  setupTabSynchronization();
  authActions.initialize();
}