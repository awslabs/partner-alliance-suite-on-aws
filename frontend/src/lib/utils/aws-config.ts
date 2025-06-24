// Configuration AWS générée automatiquement depuis les stacks CDK
// Ce fichier est généré par le script cdk/scripts/generate-frontend-config.ps1

// Import direct du fichier de configuration
import configData from '../../aws-config.json';

// Types pour la configuration AWS
export interface AWSConfig {
  metadata: {
    generatedAt: string;
    environment: string;
    awsProfile: string;
    awsAccountId: string;
    awsRegion: string;
  };
  aws: {
    region: string;
    userPoolId: string;
    userPoolWebClientId: string;
    identityPoolId?: string;
    apiUrl: string;
  };
  cognito: {
    authority: string;
    domainName?: string | null;
    domainURL?: string | null;
  };
  api: {
    baseUrl: string;
    endpoints: {
      customerReferences: string;
      packagedOfferings: string;
      apnDesignations: string;
    };
  };
  database: {
    tableName?: string | null;
  };
  app: {
    name: string;
    version: string;
    environment: string;
  };
}

// Configuration importée directement depuis le fichier JSON généré
export const awsConfig: AWSConfig = configData as AWSConfig;

// Configuration OIDC pour Cognito basée sur la configuration générée
export const COGNITO_OIDC_CONFIG = {
  authority: awsConfig.cognito.authority,
  client_id: awsConfig.aws.userPoolWebClientId,
  redirect_uri: typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : 'http://localhost:5173/auth/callback',
  post_logout_redirect_uri: typeof window !== 'undefined' ? `${window.location.origin}/login` : 'http://localhost:5173/login',
  response_type: 'code',
  scope: 'email openid profile',
  automaticSilentRenew: true,
  silent_redirect_uri: typeof window !== 'undefined' ? `${window.location.origin}/auth/silent-callback` : 'http://localhost:5173/auth/silent-callback'
};

// Configuration Identity Pool pour les credentials AWS
export const IDENTITY_POOL_CONFIG = {
  identityPoolId: awsConfig.aws.identityPoolId,
  region: awsConfig.aws.region,
  userPoolId: awsConfig.aws.userPoolId,
  userPoolWebClientId: awsConfig.aws.userPoolWebClientId,
  logins: {
    [`cognito-idp.${awsConfig.aws.region}.amazonaws.com/${awsConfig.aws.userPoolId}`]: null // Sera rempli avec l'ID token
  }
};

// Configuration de l'authentification
export const AUTH_CONFIG = {
  tokenStorageKey: 'churros-machine-tokens',
  refreshThreshold: 5 * 60 * 1000, // 5 minutes avant expiration
  maxRetries: 3
};

// Configuration UI
export const UI_CONFIG = {
  itemsPerPage: 10,
  debounceDelay: 300,
  toastDuration: 5000
};

// Validation de la configuration
export const validateConfig = (): boolean => {
  const requiredFields = [
    awsConfig.aws.userPoolId,
    awsConfig.aws.userPoolWebClientId,
    awsConfig.aws.apiUrl
  ];

  const hasPlaceholders = requiredFields.some(field => 
    field?.includes('XXXXXXXXX') || field?.includes('XXXXXXXXXX')
  );

  if (hasPlaceholders) {
    console.warn('⚠️ Configuration AWS incomplète - des valeurs placeholder sont présentes');
    return false;
  }

  const hasEmptyFields = requiredFields.some(field => !field);
  if (hasEmptyFields) {
    console.warn('⚠️ Configuration AWS incomplète - des champs requis sont vides');
    return false;
  }

  return true;
};

// Fonction utilitaire pour obtenir l'URL complète d'un endpoint API
export const getApiEndpoint = (endpoint: keyof typeof awsConfig.api.endpoints): string => {
  const baseUrl = awsConfig.api.baseUrl.endsWith('/') 
    ? awsConfig.api.baseUrl.slice(0, -1) 
    : awsConfig.api.baseUrl;
  const endpointPath = awsConfig.api.endpoints[endpoint];
  return `${baseUrl}${endpointPath}`;
};

// Fonction utilitaire pour vérifier si la configuration est en mode développement
export const isDevelopment = (): boolean => {
  return awsConfig.app.environment === 'development' || awsConfig.app.environment === 'dev';
};

// Fonction utilitaire pour obtenir les informations de métadonnées
export const getConfigMetadata = () => {
  return {
    ...awsConfig.metadata,
    isValid: validateConfig(),
    configGeneratedAt: new Date(awsConfig.metadata.generatedAt)
  };
};

// Export par défaut pour faciliter l'import
export default {
  awsConfig,
  COGNITO_OIDC_CONFIG,
  IDENTITY_POOL_CONFIG,
  AUTH_CONFIG,
  UI_CONFIG,
  validateConfig,
  getApiEndpoint,
  isDevelopment,
  getConfigMetadata
};