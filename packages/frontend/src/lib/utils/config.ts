import { _ } from '$lib/i18n';
import { get } from 'svelte/store';
// Configuration AWS - Valeurs récupérées depuis les stacks CDK déployées
export const AWS_CONFIG = {
  region: 'us-east-1',
  userPoolId: 'us-east-1_5lBnoJMeE', // User Pool depuis AuthStack déployé
  userPoolWebClientId: '6b17s1foc1og0cihddben16cfe', // Client depuis AuthStack déployé
  identityPoolId: 'us-east-1:8fee79ef-3510-4a25-a136-1137e7382f8d', // Identity Pool depuis AuthStack déployé
  apiUrl: 'https://o4byyzy0e5.execute-api.us-east-1.amazonaws.com/prod/' // Depuis ApiStack output
};

// Configuration OIDC pour Cognito
export const COGNITO_OIDC_CONFIG = {
  authority: `https://cognito-idp.${AWS_CONFIG.region}.amazonaws.com/${AWS_CONFIG.userPoolId}`,
  client_id: AWS_CONFIG.userPoolWebClientId,
  redirect_uri: typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : 'http://localhost:5173/auth/callback',
  post_logout_redirect_uri: typeof window !== 'undefined' ? `${window.location.origin}/login` : 'http://localhost:5173/login',
  response_type: 'code',
  scope: 'email openid profile',
  automaticSilentRenew: true,
  silent_redirect_uri: typeof window !== 'undefined' ? `${window.location.origin}/auth/silent-callback` : 'http://localhost:5173/auth/silent-callback'
};

// Configuration Identity Pool pour les credentials AWS
export const IDENTITY_POOL_CONFIG = {
  identityPoolId: AWS_CONFIG.identityPoolId,
  region: AWS_CONFIG.region,
  userPoolId: AWS_CONFIG.userPoolId,
  userPoolWebClientId: AWS_CONFIG.userPoolWebClientId,
  logins: {
    [`cognito-idp.${AWS_CONFIG.region}.amazonaws.com/${AWS_CONFIG.userPoolId}`]: null // Sera rempli avec l'ID token
  }
};

// Informations sur la personnalisation Cognito appliquée
export const COGNITO_CUSTOMIZATION = {
  domainName: 'aws-partner-alliance-suite-dev-123456', // Will be updated by deployment script
  domainURL: 'https://aws-partner-alliance-suite-dev-123456.auth.us-east-1.amazoncognito.com', // Will be updated by deployment script
  clientName: "Translation: domains.common.general.partnerAllianceSuiteOnAws_",
  uiCustomized: true,
  features: {
    customBanner: true,
    hideForgotPassword: true,
    customColors: '#3b82f6',
    customStyling: true
  }
};

// Configuration de l'environnement
export const APP_CONFIG = {
  name: 'Partner Alliance Suite on AWS Frontend',
  version: '1.0.0',
  environment: 'development', // development | production
  debug: true
};

// Configuration du debug - permet de contrôler la verbosité des logs
export const DEBUG_CONFIG: {
  enabled: boolean;
  services: {
    awsCredentials: boolean;
    apiService: boolean;
    auth: boolean;
    narratives: boolean;
    solutionMatrix: boolean;
    cvp: boolean;
    customerReferences: boolean;
    packagedOfferings: boolean;
    apnDesignations: boolean;
    business: boolean;
  };
  isEnabled: (type?: string) => boolean;
} = {
  // Debug général (erreurs importantes, succès majeurs)
  enabled: true,

  // Debug détaillé des services (peut être très verbeux)
  services: {
    // Debug des credentials AWS (cache, obtention, etc.)
    awsCredentials: false,

    // Debug de l'API service (authentification à chaque requête)
    apiService: false,

    // Debug de l'authentification OIDC
    auth: true,

    // Debug des narratives
    narratives: true,

    // Debug de la solution matrix
    solutionMatrix: true,

    // Debug des CVP
    cvp: true,

    // Debug des customer references
    customerReferences: true,

    // Debug des packaged offerings
    packagedOfferings: true,

    // Debug des APN designations
    apnDesignations: true,

    // Debug des autres services métier
    business: true
  },

  // Fonction utilitaire pour vérifier si un type de debug est activé
  isEnabled: (type?: string): boolean => {
    if (!DEBUG_CONFIG.enabled) return false;
    if (!type) return true;
    return (DEBUG_CONFIG.services as any)[type] ?? false;
  }
};

// Configuration des endpoints API
export const API_ENDPOINTS = {
  customerReferences: '/customer-references',
  packagedOfferings: '/packaged-offerings',
  apnDesignations: '/apn-designations',
  enterprise: '/enterprise'
};

// Configuration de l'authentification
export const AUTH_CONFIG = {
  tokenStorageKey: 'aws-partner-alliance-suite-tokens',
  refreshThreshold: 5 * 60 * 1000, // 5 minutes avant expiration
  maxRetries: 3
};

// Configuration UI
export const UI_CONFIG = {
  itemsPerPage: 10,
  debounceDelay: 300,
  toastDuration: 5000
};

// Validation des configurations
export const validateConfig = (): boolean => {
  const requiredFields = [
    AWS_CONFIG.userPoolId,
    AWS_CONFIG.userPoolWebClientId,
    AWS_CONFIG.apiUrl
  ];

  const hasPlaceholders = requiredFields.some(field =>
    field.includes('XXXXXXXXX') || field.includes('XXXXXXXXXX')
  );

  if (hasPlaceholders) {
    return false;
  }

  return true;
};

// Export par défaut pour faciliter l'import
export default {
  AWS_CONFIG,
  IDENTITY_POOL_CONFIG,
  APP_CONFIG,
  DEBUG_CONFIG,
  API_ENDPOINTS,
  AUTH_CONFIG,
  UI_CONFIG,
  validateConfig
};