import { UserManager, type User as OidcUser } from 'oidc-client-ts';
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

// Validation de la configuration au démarrage
if (!validateConfig()) {
  console.error('❌ Configuration AWS invalide - vérifiez que les stacks CDK sont déployées');
  if (isDevelopment()) {
    console.warn('💡 Exécutez: cd cdk && .\\scripts\\generate-frontend-config.ps1');
  }
}

// Configuration du UserManager OIDC avec la nouvelle configuration automatique
export const userManager = new UserManager({
  ...COGNITO_OIDC_CONFIG,
});

// Fonction de déconnexion avec redirection vers Cognito
export async function signOutRedirect(): Promise<void> {
  const clientId = awsConfig.aws.userPoolWebClientId;
  const logoutUri = COGNITO_OIDC_CONFIG.post_logout_redirect_uri;
  const redirectUri = COGNITO_OIDC_CONFIG.redirect_uri;
  
  // Utiliser le domaine Cognito depuis la configuration ou construire l'URL par défaut
  const cognitoDomain = awsConfig.cognito.domainURL ||
    `https://churros-machine-0980bde0.auth.${awsConfig.aws.region}.amazoncognito.com`;
  
  // Supprimer l'utilisateur du stockage local
  await userManager.removeUser();
  
  // Rediriger vers l'endpoint de déconnexion Cognito avec les paramètres requis
  // Pour la déconnexion, on n'utilise que client_id et post_logout_redirect_uri
  const logoutUrl = `${cognitoDomain}/logout?client_id=${clientId}&logout_uri=${encodeURIComponent(logoutUri)}`;
  window.location.href = logoutUrl;
}

export class AuthService {
  private userManager: UserManager;

  constructor() {
    this.userManager = userManager;
    
    // Configuration des événements
    this.userManager.events.addUserLoaded((user) => {
      console.log('✅ Utilisateur chargé:', user.profile?.email);
    });

    this.userManager.events.addUserUnloaded(() => {
      console.log('👋 Utilisateur déchargé');
    });

    this.userManager.events.addAccessTokenExpiring(() => {
      console.log('⚠️ Token d\'accès sur le point d\'expirer');
    });

    this.userManager.events.addAccessTokenExpired(() => {
      console.log('❌ Token d\'accès expiré');
    });

    this.userManager.events.addSilentRenewError((error) => {
      console.error('❌ Erreur de renouvellement silencieux:', error);
    });
  }

  /**
   * Initier la connexion avec redirection vers Cognito
   */
  async signIn(credentials?: LoginCredentials): Promise<void> {
    try {
      console.log('🔐 Redirection vers la page de connexion Cognito...');
      await this.userManager.signinRedirect();
    } catch (error: any) {
      console.error('❌ Erreur lors de la redirection de connexion:', error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Gérer le callback de connexion après redirection depuis Cognito
   */
  async handleSigninCallback(): Promise<{ user: User; tokens: AuthTokens }> {
    try {
      console.log('🔄 Traitement du callback de connexion...');
      const oidcUser = await this.userManager.signinCallback();
      
      if (!oidcUser) {
        throw new Error('Aucun utilisateur retourné par le callback');
      }

      const user = this.mapOidcUserToUser(oidcUser);
      const tokens = this.mapOidcUserToTokens(oidcUser);

      console.log('✅ Connexion réussie pour:', user.email);
      return { user, tokens };
    } catch (error: any) {
      console.error('❌ Erreur lors du traitement du callback:', error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Déconnexion utilisateur
   */
  async signOut(): Promise<void> {
    try {
      console.log('👋 Déconnexion en cours...');
      await signOutRedirect();
    } catch (error: any) {
      console.error('❌ Erreur de déconnexion:', error);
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
      console.error('❌ Erreur récupération utilisateur:', error);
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
      console.error('❌ Erreur récupération tokens:', error);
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
      console.error('❌ Erreur récupération token pour API:', error);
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
      console.error('❌ Erreur récupération ID token:', error);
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
    } catch {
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
      console.log('🔄 Rafraîchissement des tokens...');
      const oidcUser = await this.userManager.signinSilent();
      
      if (!oidcUser) {
        throw new Error('Impossible de rafraîchir les tokens');
      }

      return this.mapOidcUserToTokens(oidcUser);
    } catch (error: any) {
      console.error('❌ Erreur rafraîchissement tokens:', error);
      throw this.handleAuthError(error);
    }
  }

  /**
   * Gérer le callback silencieux pour le renouvellement des tokens
   */
  async handleSilentCallback(): Promise<void> {
    try {
      await this.userManager.signinSilentCallback();
      console.log('✅ Renouvellement silencieux réussi');
    } catch (error: any) {
      console.error('❌ Erreur callback silencieux:', error);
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
      expiresAt: oidcUser.expires_at ? oidcUser.expires_at * 1000 : Date.now() + 3600000
    };
  }

  /**
   * Gestion des erreurs d'authentification
   */
  private handleAuthError(error: any): AuthError {
    const authError: AuthError = {
      code: error.name || 'AUTH_ERROR',
      message: error.message || 'Erreur d\'authentification',
      name: error.name || 'AuthError'
    };

    // Mapping des erreurs OIDC communes
    switch (error.name) {
      case 'UserCancelled':
        authError.message = 'Connexion annulée par l\'utilisateur';
        break;
      case 'NetworkError':
        authError.message = 'Erreur de connexion réseau';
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