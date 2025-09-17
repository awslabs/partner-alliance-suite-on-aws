// Types pour l'authentification AWS Cognito

export interface User {
  id: string;
  email: string;
  username: string;
  attributes?: Record<string, any>;
}

export interface AuthTokens {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  tokens: AuthTokens | null;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthError {
  code: string;
  message: string;
  name?: string;
  details?: any;
}

// Types pour les événements d'authentification
export type AuthEvent = 
  | 'signIn'
  | 'signOut'
  | 'tokenRefresh'
  | 'sessionExpired'
  | 'authError';

export interface AuthEventData {
  event: AuthEvent;
  data?: any;
  error?: AuthError;
}

// Configuration AWS Cognito
export interface CognitoConfig {
  region: string;
  userPoolId: string;
  userPoolWebClientId: string;
}

// Réponses de l'API Cognito
export interface CognitoSignInResponse {
  AccessToken: string;
  IdToken: string;
  RefreshToken: string;
  ExpiresIn: number;
  TokenType: string;
}

export interface CognitoUserAttributes {
  email: string;
  email_verified: boolean;
  sub: string;
  [key: string]: any;
}