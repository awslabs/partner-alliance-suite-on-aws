// Exemple d'utilisation de la configuration AWS générée automatiquement
// Ce fichier montre comment utiliser la nouvelle configuration dans votre application

import { 
  awsConfig, 
  COGNITO_OIDC_CONFIG, 
  IDENTITY_POOL_CONFIG,
  getApiEndpoint,
  validateConfig,
  isDevelopment,
  getConfigMetadata
} from '$lib/utils/aws-config';

// Exemple 1: Utilisation basique de la configuration
export function basicConfigUsage() {
  console.log('=== Configuration AWS ===');
  console.log('Région:', awsConfig.aws.region);
  console.log('User Pool ID:', awsConfig.aws.userPoolId);
  console.log('API URL:', awsConfig.aws.apiUrl);
  console.log('Environnement:', awsConfig.app.environment);
}

// Exemple 2: Validation de la configuration
export function validateConfiguration() {
  const isValid = validateConfig();
  const metadata = getConfigMetadata();
  
  console.log('=== Validation de la Configuration ===');
  console.log('Configuration valide:', isValid);
  console.log('Générée le:', metadata.configGeneratedAt);
  console.log('Compte AWS:', metadata.awsAccountId);
  console.log('Profil AWS:', metadata.awsProfile);
  
  if (!isValid) {
    console.warn('⚠️ Configuration invalide - vérifiez les stacks CDK');
  }
}

// Exemple 3: Construction d'URLs d'API
export function apiEndpointExamples() {
  console.log('=== Endpoints API ===');
  console.log('Customer References:', getApiEndpoint('customerReferences'));
  console.log('Packaged Offerings:', getApiEndpoint('packagedOfferings'));
  console.log('APN Designations:', getApiEndpoint('apnDesignations'));
}

// Exemple 4: Configuration Cognito pour l'authentification
export function cognitoConfigExample() {
  console.log('=== Configuration Cognito ===');
  console.log('Authority:', COGNITO_OIDC_CONFIG.authority);
  console.log('Client ID:', COGNITO_OIDC_CONFIG.client_id);
  console.log('Redirect URI:', COGNITO_OIDC_CONFIG.redirect_uri);
  
  // Configuration pour AWS SDK
  console.log('=== Identity Pool Config ===');
  console.log('Identity Pool ID:', IDENTITY_POOL_CONFIG.identityPoolId);
  console.log('Région:', IDENTITY_POOL_CONFIG.region);
}

// Exemple 5: Gestion des environnements
export function environmentHandling() {
  const isDev = isDevelopment();
  
  console.log('=== Gestion des Environnements ===');
  console.log('Mode développement:', isDev);
  
  if (isDev) {
    console.log('🔧 Mode développement activé');
    console.log('Debug logs activés');
  } else {
    console.log('🚀 Mode production');
    console.log('Optimisations activées');
  }
}

// Exemple 6: Utilisation avec fetch pour appeler l'API
export async function apiCallExample() {
  try {
    const endpoint = getApiEndpoint('customerReferences');
    
    console.log('=== Exemple d\'appel API ===');
    console.log('Endpoint:', endpoint);
    
    // Note: Dans un vrai cas d'usage, vous auriez besoin d'un token d'authentification
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        // 'Authorization': `Bearer ${token}` // Token JWT requis
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('Données reçues:', data);
    } else {
      console.error('Erreur API:', response.status, response.statusText);
    }
  } catch (error) {
    console.error('Erreur lors de l\'appel API:', error);
  }
}

// Exemple 7: Configuration complète pour un service d'authentification
export function authServiceConfig() {
  return {
    // Configuration OIDC pour oidc-client-ts
    oidcConfig: COGNITO_OIDC_CONFIG,
    
    // Configuration AWS Cognito
    cognitoConfig: {
      region: awsConfig.aws.region,
      userPoolId: awsConfig.aws.userPoolId,
      userPoolWebClientId: awsConfig.aws.userPoolWebClientId,
      identityPoolId: awsConfig.aws.identityPoolId,
      authority: awsConfig.cognito.authority
    },
    
    // Configuration API
    apiConfig: {
      baseUrl: awsConfig.api.baseUrl,
      endpoints: awsConfig.api.endpoints
    }
  };
}

// Fonction utilitaire pour afficher toute la configuration (debug)
export function debugConfiguration() {
  console.log('=== Configuration Complète (Debug) ===');
  console.log(JSON.stringify(awsConfig, null, 2));
  
  console.log('=== Métadonnées ===');
  console.log(JSON.stringify(getConfigMetadata(), null, 2));
  
  console.log('=== Validation ===');
  validateConfiguration();
}

// Export de toutes les fonctions d'exemple
export const configExamples = {
  basicConfigUsage,
  validateConfiguration,
  apiEndpointExamples,
  cognitoConfigExample,
  environmentHandling,
  apiCallExample,
  authServiceConfig,
  debugConfiguration
};

export default configExamples;