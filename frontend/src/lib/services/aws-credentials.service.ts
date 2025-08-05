/**
 * Service pour gérer les credentials AWS via Cognito Identity Pool
 */

import { CognitoIdentityClient, GetIdCommand, GetCredentialsForIdentityCommand } from '@aws-sdk/client-cognito-identity';
import { awsConfig, IDENTITY_POOL_CONFIG, validateConfig, isDevelopment } from '$lib/utils/aws-config';
import { DEBUG_CONFIG } from '$lib/utils/config';

export interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken: string;
  expiration: Date;
}

export interface CredentialsResult {
  success: boolean;
  credentials?: AWSCredentials;
  error?: string;
}

export class AWSCredentialsService {
  private cognitoIdentityClient: CognitoIdentityClient;
  private cachedCredentials: AWSCredentials | null = null;
  private credentialsExpiry: Date | null = null;

  constructor() {
    // Validation de la configuration au démarrage
    if (!validateConfig()) {
      console.error('❌ Configuration AWS invalide pour le service Credentials');
      if (isDevelopment()) {
        console.warn('💡 Exécutez: cd cdk && .\\scripts\\generate-frontend-config.ps1');
      }
    }

    this.cognitoIdentityClient = new CognitoIdentityClient({
      region: awsConfig.aws.region
    });
  }

  /**
   * Obtenir des credentials AWS temporaires en échangeant un ID token
   */
  async getAWSCredentials(idToken: string): Promise<CredentialsResult> {
    try {
      // Vérifier si on a des credentials valides en cache
      if (this.cachedCredentials && this.credentialsExpiry && new Date() < this.credentialsExpiry) {
        if (DEBUG_CONFIG.isEnabled('awsCredentials')) {
          console.log('🔑 Utilisation des credentials AWS en cache');
        }
        return {
          success: true,
          credentials: this.cachedCredentials
        };
      }

      if (DEBUG_CONFIG.isEnabled('awsCredentials')) {
        console.log('🔄 Échange ID token → AWS credentials...');
      }

      // Étape 1: Obtenir l'Identity ID
      const getIdCommand = new GetIdCommand({
        IdentityPoolId: IDENTITY_POOL_CONFIG.identityPoolId,
        Logins: {
          [`cognito-idp.${awsConfig.aws.region}.amazonaws.com/${awsConfig.aws.userPoolId}`]: idToken
        }
      });

      const identityResponse = await this.cognitoIdentityClient.send(getIdCommand);
      
      if (!identityResponse.IdentityId) {
        throw new Error('Impossible d\'obtenir l\'Identity ID');
      }

      if (DEBUG_CONFIG.isEnabled('awsCredentials')) {
        console.log('✅ Identity ID obtenu:', identityResponse.IdentityId.substring(0, 20) + '...');
      }

      // Étape 2: Obtenir les credentials temporaires
      const getCredentialsCommand = new GetCredentialsForIdentityCommand({
        IdentityId: identityResponse.IdentityId,
        Logins: {
          [`cognito-idp.${awsConfig.aws.region}.amazonaws.com/${awsConfig.aws.userPoolId}`]: idToken
        }
      });

      const credentialsResponse = await this.cognitoIdentityClient.send(getCredentialsCommand);
      
      if (!credentialsResponse.Credentials) {
        throw new Error('Impossible d\'obtenir les credentials AWS');
      }

      const credentials: AWSCredentials = {
        accessKeyId: credentialsResponse.Credentials.AccessKeyId!,
        secretAccessKey: credentialsResponse.Credentials.SecretKey!,
        sessionToken: credentialsResponse.Credentials.SessionToken!,
        expiration: credentialsResponse.Credentials.Expiration!
      };

      // Mettre en cache les credentials
      this.cachedCredentials = credentials;
      this.credentialsExpiry = new Date(credentials.expiration.getTime() - 5 * 60 * 1000); // 5 minutes avant expiration

      if (DEBUG_CONFIG.isEnabled('awsCredentials')) {
        console.log('✅ Credentials AWS obtenus, expiration:', credentials.expiration);
      }

      return {
        success: true,
        credentials
      };

    } catch (error: any) {
      console.error('❌ Erreur lors de l\'obtention des credentials AWS:', error);
      
      return {
        success: false,
        error: error.message || 'Erreur inconnue lors de l\'obtention des credentials'
      };
    }
  }

  /**
   * Vérifier si les credentials sont valides
   */
  hasValidCredentials(): boolean {
    return this.cachedCredentials !== null && 
           this.credentialsExpiry !== null && 
           new Date() < this.credentialsExpiry;
  }

  /**
   * Obtenir les credentials en cache (si valides)
   */
  getCachedCredentials(): AWSCredentials | null {
    if (this.hasValidCredentials()) {
      return this.cachedCredentials;
    }
    return null;
  }

  /**
   * Nettoyer le cache des credentials
   */
  clearCredentials(): void {
    this.cachedCredentials = null;
    this.credentialsExpiry = null;
    if (DEBUG_CONFIG.isEnabled('awsCredentials')) {
      console.log('🧹 Cache des credentials AWS nettoyé');
    }
  }

  /**
   * Obtenir les informations de debug sur les credentials
   */
  getCredentialsInfo(): { hasCredentials: boolean; expiresAt: Date | null; timeLeft: number | null } {
    return {
      hasCredentials: this.hasValidCredentials(),
      expiresAt: this.credentialsExpiry,
      timeLeft: this.credentialsExpiry ? Math.max(0, this.credentialsExpiry.getTime() - Date.now()) : null
    };
  }
}

// Instance singleton du service
export const awsCredentialsService = new AWSCredentialsService();

// Exposer le service globalement pour les tests
if (typeof window !== 'undefined') {
  (window as any).awsCredentialsService = awsCredentialsService;
}