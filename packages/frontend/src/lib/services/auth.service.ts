import { UserManager, WebStorageStateStore, type User as OidcUser } from 'oidc-client-ts';
import type {
  LoginCredentials,
  User,
  AuthTokens,
  AuthError
} from '$lib/types/auth.types';
import {
  awsConfig,
  COGNITO_OIDC_CONFIG,
  validateConfig,
  isDevelopment
} from '$lib/utils/aws-config';
import { logger } from '$lib/utils/logger';
  import { _, t } from '$lib/i18n';;
import { get } from 'svelte/store';

// Validation de la configuration au démarrage
if (!validateConfig()) {
  logger.error("Configuration AWS invalide");
  if (isDevelopment()) {
    logger.info("Mode développement activé");
  }
}

// Configuration du UserManager OIDC avec stockage partagé entre onglets
const createUserManagerConfig = () => {
  const config: any = { ...COGNITO_OIDC_CONFIG };
  
  // Configuration du stockage partagé entre onglets (localStorage au lieu de sessionStorage)
  if (typeof window !== 'undefined') {
    config.userStore = new WebStorageStateStore({ store: window.localStorage });
    config.stateStore = new WebStorageStateStore({ store: window.localStorage });
  }
  
  return config;
};

export const userManager = new UserManager(createUserManagerConfig());

// Fonction de déconnexion avec redirection locale directe
export async function signOutRedirect(): Promise<void> {
  // Supprimer l'utilisateur du stockage local
  await userManager.removeUser();
  
  // Rediriger directement vers la page de login locale (éviter Cognito)
  window.location.href = 'http://localhost:5173/login';
}

export class AuthService {
  private userManager: UserManager;

  constructor() {
    this.userManager = userManager;
    
    // Configuration des événements
    this.userManager.events.addUserLoaded((user: any) => {
      logger.debug('Utilisateur chargé', { email: user?.profile.email });
    });

    this.userManager.events.addUserUnloaded(() => {
      logger.debug('Utilisateur déchargé');
    });

    this.userManager.events.addAccessTokenExpiring(() => {
      logger.debug("Token d'accès en cours d'expiration");
    });

    this.userManager.events.addAccessTokenExpired(() => {
      logger.debug("Token d'accès expiré");
    });

    this.userManager.events.addSilentRenewError((error: any) => {
      logger.error("Translation: domains.auth.general.erreurLorsDuRenouvellement_", error);
    });
  }

  /**
   * Initier la connexion avec redirection vers Cognito
   */
  async signIn(credentials?: LoginCredentials): Promise<void> {
    try {
      logger.debug("Translation: domains.auth.general.redirectionVersLaPageDeCo");
      await this.userManager.signinRedirect();
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaConnexion", error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Gérer le callback de connexion après redirection depuis Cognito
   */
  async handleSigninCallback(): Promise<{ user: User; tokens: AuthTokens }> {
    try {
      logger.debug("Translation: domains.auth.general.traitementDuCallbackDeConn");
      const oidcUser = await this.userManager.signinCallback();
      
      if (!oidcUser) {
        throw new Error('Aucun utilisateur retourné par le callback');
      }

      const user = this.mapOidcUserToUser(oidcUser);
      const tokens = this.mapOidcUserToTokens(oidcUser);

      logger.debug('Connexion réussie pour', { email: user.email });
      return { user, tokens };
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDuCallbackDeCon", error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Déconnexion utilisateur
   */
  async signOut(): Promise<boolean> {
    try {
      await this.userManager.signoutRedirect();
      return true;
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaDConnexion", error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Récupérer l'utilisateur actuel
   */
  async getCurrentUser(): Promise<User> {
    try {
      const oidcUser = await this.userManager.getUser();
      
      if (!oidcUser || oidcUser.expired) {
        throw new Error('Aucun utilisateur connecté ou session expirée');
      }

      return this.mapOidcUserToUser(oidcUser);
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaRCupRation", error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Récupérer les tokens JWT
   */
  async getTokens(): Promise<AuthTokens> {
    try {
      const oidcUser = await this.userManager.getUser();
      
      if (!oidcUser || oidcUser.expired) {
        throw new Error('Aucun token disponible ou session expirée');
      }

      return this.mapOidcUserToTokens(oidcUser);
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaRCupRation", error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Récupérer le token d'accès pour les appels API
   * IMPORTANT: Utilise l'ID Token car l'API Gateway Cognito l'attend
   */
  async getAccessToken(): Promise<string> {
    try {
      const oidcUser = await this.userManager.getUser();
      
      if (!oidcUser || oidcUser.expired) {
        // Essayer de renouveler silencieusement
        const renewedUser = await this.userManager.signinSilent();
        if (!renewedUser) {
          throw new Error('Impossible de renouveler le token');
        }
        // Utiliser l'ID Token pour l'API Gateway Cognito
        return renewedUser.id_token || renewedUser.access_token;
      }

      // Utiliser l'ID Token pour l'API Gateway Cognito
      return oidcUser.id_token || oidcUser.access_token;
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaRCupRation", error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Récupérer spécifiquement l'ID Token pour l'API Gateway
   */
  async getIdToken(): Promise<string> {
    try {
      const oidcUser = await this.userManager.getUser();
      
      if (!oidcUser || oidcUser.expired) {
        // Essayer de renouveler silencieusement
        const renewedUser = await this.userManager.signinSilent();
        if (!renewedUser) {
          throw new Error('Impossible de renouveler le token');
        }
        if (!renewedUser.id_token) {
          throw new Error('Aucun ID Token disponible');
        }
        return renewedUser.id_token;
      }

      if (!oidcUser.id_token) {
        throw new Error('Aucun ID Token disponible');
      }

      return oidcUser.id_token;
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDeLaRCupRation", error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Vérifier si l'utilisateur est connecté
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      const oidcUser = await this.userManager.getUser();
      return oidcUser !== null && !oidcUser.expired;
    } catch (error) {
      return false;
    }
  }

  /**
   * Vérifier si le token est expiré
   */
  isTokenExpired(tokens: AuthTokens): boolean {
    return Date.now() >= tokens.expiresAt;
  }

  /**
   * Rafraîchir les tokens
   */
  async refreshTokens(): Promise<AuthTokens> {
    try {
      logger.debug("Translation: domains.auth.general.rafraChissementDesTokensEn");
      const oidcUser = await this.userManager.signinSilent();
      
      if (!oidcUser) {
        throw new Error('Impossible de rafraîchir les tokens');
      }

      return this.mapOidcUserToTokens(oidcUser);
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDuRafraChissemen", error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Gérer le callback silencieux pour le renouvellement des tokens
   */
  async handleSilentCallback(): Promise<void> {
    try {
      await this.userManager.signinSilentCallback();
      logger.info("Callback silencieux traité avec succès");
    } catch (error: any) {
      logger.error("Translation: domains.auth.general.erreurLorsDuCallbackSilenc", error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Mapper un utilisateur OIDC vers notre type User
   */
  private mapOidcUserToUser(oidcUser: OidcUser): User {
    return {
      id: oidcUser.profile.sub || '',
      email: oidcUser.profile.email || '',
      username: oidcUser.profile.preferred_username || oidcUser.profile.email || '',
      attributes: oidcUser.profile
    };
  }

  /**
   * Mapper un utilisateur OIDC vers nos tokens
   */
  private mapOidcUserToTokens(oidcUser: OidcUser): AuthTokens {
    return {
      accessToken: oidcUser.access_token,
      idToken: oidcUser.id_token || '',
      refreshToken: oidcUser.refresh_token || '',
      expiresAt: oidcUser?.expires_at ? oidcUser.expires_at * 1000 : Date.now() + 3600000
    };
  }

  /**
   * Gestion des erreurs d'authentification
   */
  private handleAuthError(error: any): AuthError {
    const authError: AuthError = {
      code: error.name || 'UNKNOWN_ERROR',
      message: error.message || 'Erreur inconnue',
      details: error
    };

    // Mapping des erreurs OIDC communes
    switch (error.name) {
      case 'UserCancelled':
        authError.message = 'Connexion annulée par l\'utilisateur';
        break;
      case 'NetworkError':
        authError.message = "Translation: domains.auth.general.erreurRSeauLorsDeLaConne";
        break;
      case 'TokenExpiredError':
        authError.message = 'Session expirée, veuillez vous reconnecter';
        break;
      default:
        // Garder le message d'erreur original pour les erreurs non mappées
        break;
    }

    return authError;
  }
}

// Instance singleton du service d'authentification
export const authService = new AuthService();