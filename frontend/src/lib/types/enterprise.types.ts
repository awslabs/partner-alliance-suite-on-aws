// ============================================================================
// ENTERPRISE FRONTEND TYPES
// ============================================================================
// Types spécifiques au frontend pour la gestion de l'entreprise
// Inclut les types partagés et les extensions UI

import type {
  Enterprise,
  CreateEnterpriseRequest,
  UpdateEnterpriseRequest,
  AIPopulateRequest,
  AIPopulateResponse,
  EnterpriseSize
} from '../../shared-types';

import { t } from '$lib/utils/temp-i18n';
import {
  ENTERPRISE_SIZES,
  ENTERPRISE_SECTORS,
  ENTERPRISE_VALIDATION

} from '../../shared-types';

// ============================================================================
// RE-EXPORT DES TYPES PARTAGÉS
// ============================================================================

export type {
  Enterprise,
  CreateEnterpriseRequest,
  UpdateEnterpriseRequest,
  AIPopulateRequest,
  AIPopulateResponse,
  EnterpriseSize
};

export {
  ENTERPRISE_SIZES,
  ENTERPRISE_SECTORS,
  ENTERPRISE_VALIDATION
};

// ============================================================================
// TYPES SPÉCIFIQUES AU FRONTEND
// ============================================================================

/**
 * Enterprise Form State - État du formulaire d'entreprise
 * Utilisé pour la gestion des formulaires de création/modification
 */
export interface EnterpriseFormState {
  // Données du formulaire
  name: string;
  sector: string;
  size: EnterpriseSize | '';
  revenue: string;                    // String pour la saisie utilisateur
  revenueCurrency: string;
  employeeCount: string;              // String pour la saisie utilisateur
  headquarters: string;
  website: string;
  description: string;
  strategy: string;                   // Stratégie d'entreprise
  
  // États du formulaire
  isLoading: boolean;
  isSubmitting: boolean;
  isDirty: boolean;                   // Indique si le formulaire a été modifié
  
  // Gestion des erreurs
  errors: EnterpriseFormErrors;
  
  // Pré-peuplement IA
  aiPopulateLoading: boolean;
  aiGeneratedFields: string[];        // Champs trouvés par l'IA (bleu)
  aiNotFoundFields: string[];         // Champs non trouvés par l'IA (jaune)
  showAIIndicators: boolean;          // Afficher les indicateurs IA
}

/**
 * Enterprise Form Errors - Erreurs de validation du formulaire
 */
export interface EnterpriseFormErrors {
  name?: string;
  sector?: string;
  size?: string;
  revenue?: string;
  revenueCurrency?: string;
  employeeCount?: string;
  headquarters?: string;
  website?: string;
  description?: string;
  strategy?: string;                  // Erreur pour la stratégie
  general?: string;                   // Erreur générale (ex: erreur serveur)
}

/**
 * Enterprise Form Mode - Mode du formulaire
 */
export type EnterpriseFormMode = 'create' | 'edit' | 'view';

/**
 * Enterprise Form Props - Props pour le composant formulaire
 */
export interface EnterpriseFormProps {
  mode: EnterpriseFormMode;
  enterprise?: Enterprise | null;
  onSubmit: (data: CreateEnterpriseRequest | UpdateEnterpriseRequest) => Promise<void>;
  onCancel?: () => void;
  onAIPopulate?: (companyName: string) => Promise<void>;
  loading?: boolean;
  errors?: EnterpriseFormErrors;
}

/**
 * Enterprise Details Props - Props pour le composant de détails
 */
export interface EnterpriseDetailsProps {
  enterprise: Enterprise;
  onEdit: () => void;
  onReset: () => void;
  loading?: boolean;
}

/**
 * AI Populate Button Props - Props pour le bouton de pré-peuplement IA
 */
export interface AIPopulateButtonProps {
  companyName: string;
  onPopulate?: (companyName: string) => Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Enterprise Page State - État de la page Enterprise
 */
export interface EnterprisePageState {
  // Données
  enterprise: Enterprise | null;
  
  // États de chargement
  isLoading: boolean;
  isInitialLoading: boolean;
  
  // Mode de la page
  mode: 'view' | 'edit' | 'create';
  
  // Erreurs
  error: string | null;
  
  // Navigation
  returnUrl?: string;                 // URL de retour après configuration
}

/**
 * Enterprise Service Response - Réponse du service Enterprise
 */
export interface EnterpriseServiceResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

/**
 * Enterprise Validation Result - Résultat de validation côté client
 */
export interface EnterpriseValidationResult {
  isValid: boolean;
  errors: EnterpriseFormErrors;
}

// ============================================================================
// TYPES POUR LES COMPOSANTS UI
// ============================================================================

/**
 * Enterprise Field Props - Props communes pour les champs de formulaire
 */
export interface EnterpriseFieldProps {
  label: string;
  name: keyof EnterpriseFormState;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  aiGenerated?: boolean;              // Indique si le champ a été pré-rempli par l'IA
}

/**
 * Enterprise Select Props - Props pour les champs de sélection
 */
export interface EnterpriseSelectProps extends Omit<EnterpriseFieldProps, 'value' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  options: Array<{
    value: string;
    label: string;
    description?: string;
  }>;
  allowCustom?: boolean;              // Permet la saisie libre
}

/**
 * Enterprise Textarea Props - Props pour les zones de texte
 */
export interface EnterpriseTextareaProps extends EnterpriseFieldProps {
  rows?: number;
  maxLength?: number;
  showCounter?: boolean;
}

/**
 * Enterprise Number Field Props - Props pour les champs numériques
 */
export interface EnterpriseNumberFieldProps extends Omit<EnterpriseFieldProps, 'value' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;                    // Suffixe (ex: "€", t('common.employes'))
}

// ============================================================================
// TYPES POUR LA NAVIGATION ET L'INTÉGRATION
// ============================================================================

/**
 * Enterprise Check Result - Résultat de vérification d'entreprise
 */
export interface EnterpriseCheckResult {
  hasEnterprise: boolean;
  enterprise?: Enterprise;
  redirectUrl?: string;               // URL de redirection si pas d'entreprise
}

/**
 * Enterprise Integration Context - Contexte d'intégration avec autres fonctionnalités
 */
export interface EnterpriseIntegrationContext {
  sourceFeature: 'business-plan' | 'cvp' | 'solution-matrix' | 'direct';
  returnUrl: string;
  requiresEnterprise: boolean;
  onEnterpriseConfigured?: (enterprise: Enterprise) => void;
}

/**
 * Enterprise Middleware Options - Options pour le middleware de vérification
 */
export interface EnterpriseMiddlewareOptions {
  required: boolean;                  // Entreprise obligatoire
  redirectTo: string;                 // URL de redirection si pas d'entreprise
  returnUrl?: string;                 // URL de retour après configuration
}

// ============================================================================
// TYPES POUR LES SERVICES
// ============================================================================

/**
 * Enterprise Service Options - Options pour les appels de service
 */
export interface EnterpriseServiceOptions {
  timeout?: number;
  retries?: number;
  cache?: boolean;
}

/**
 * Enterprise AI Service Options - Options pour le service IA
 */
export interface EnterpriseAIServiceOptions extends EnterpriseServiceOptions {
  modelId?: string;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Enterprise Cache Entry - Entrée de cache pour l'entreprise
 */
export interface EnterpriseCacheEntry {
  enterprise: Enterprise;
  timestamp: number;
  ttl: number;                        // Time to live en millisecondes
}

// ============================================================================
// TYPES POUR LES ÉVÉNEMENTS ET CALLBACKS
// ============================================================================

/**
 * Enterprise Event - Événements liés à l'entreprise
 */
export type EnterpriseEvent = 
  | 'enterprise:created'
  | 'enterprise:updated'
  | 'enterprise:reset'
  | 'enterprise:ai-populated'
  | 'enterprise:validation-error'
  | 'enterprise:service-error';

/**
 * Enterprise Event Handler - Gestionnaire d'événements
 */
export type EnterpriseEventHandler<T = any> = (data: T) => void;

/**
 * Enterprise Event Data - Données des événements
 */
export interface EnterpriseEventData {
  'enterprise:created': { enterprise: Enterprise };
  'enterprise:updated': { enterprise: Enterprise; changes: Partial<Enterprise> };
  'enterprise:reset': { userId: string };
  'enterprise:ai-populated': { enterprise: Enterprise; fieldsPopulated: string[] };
  'enterprise:validation-error': { errors: EnterpriseFormErrors };
  'enterprise:service-error': { error: Error; context: string };
}

// ============================================================================
// UTILITAIRES ET HELPERS
// ============================================================================

/**
 * Enterprise Form Utilities - Utilitaires pour les formulaires
 */
export interface EnterpriseFormUtils {
  validateField: (name: keyof EnterpriseFormState, value: string) => string | undefined;
  validateForm: (state: EnterpriseFormState) => EnterpriseValidationResult;
  formatCurrency: (value: number, currency: string) => string;
  formatEmployeeCount: (count: number) => string;
  parseNumericField: (value: string) => number | undefined;
  resetForm: () => EnterpriseFormState;
  createFormFromEnterprise: (enterprise: Enterprise) => EnterpriseFormState;
  createRequestFromForm: (state: EnterpriseFormState, mode: 'create' | 'update') => CreateEnterpriseRequest | UpdateEnterpriseRequest;
}

/**
 * Enterprise Display Utilities - Utilitaires d'affichage
 */
export interface EnterpriseDisplayUtils {
  getSizeLabel: (size: EnterpriseSize) => string;
  getSizeDescription: (size: EnterpriseSize) => string;
  formatRevenue: (revenue: number, currency: string) => string;
  formatEmployeeCount: (count: number) => string;
  formatWebsiteUrl: (url: string) => string;
  getCompletionPercentage: (enterprise: Enterprise) => number;
  getFieldsCount: (enterprise: Enterprise) => { filled: number; total: number };
}

// ============================================================================
// CONSTANTES FRONTEND
// ============================================================================

/**
 * Enterprise Form Constants - Constantes pour les formulaires
 */
export const ENTERPRISE_FORM_CONSTANTS = {
  // Valeurs par défaut
  DEFAULT_CURRENCY: 'EUR',
  DEFAULT_COUNTRY: 'France',
  
  // Limites de saisie
  MAX_NAME_LENGTH: 200,
  MAX_DESCRIPTION_LENGTH: 1000,
  MAX_SECTOR_LENGTH: 100,
  MAX_HEADQUARTERS_LENGTH: 500,
  MAX_REVENUE: 999999999999,
  MAX_EMPLOYEES: 10000000,
  
  // Délais
  AI_POPULATE_TIMEOUT: 30000,        // 30 secondes
  FORM_SAVE_DEBOUNCE: 1000,          // 1 seconde
  
  // Cache
  CACHE_TTL: 5 * 60 * 1000,          // 5 minutes
  
  // Validation
  URL_PATTERN: /^https?:\/\/.+/,
  
  // Classes CSS
  AI_INDICATOR_CLASS: 'border-blue-300 bg-blue-50',
  ERROR_CLASS: 'border-red-300 bg-red-50',
  SUCCESS_CLASS: 'border-green-300 bg-green-50'
} as const;

/**
 * Enterprise Page Routes - Routes de la section Enterprise
 */
export const ENTERPRISE_ROUTES = {
  MAIN: '/enterprise',
  EDIT: '/enterprise/edit',
  CREATE: '/enterprise/create'
} as const;

/**
 * Enterprise Local Storage Keys - Clés pour le stockage local
 */
export const ENTERPRISE_STORAGE_KEYS = {
  FORM_DRAFT: 'enterprise_form_draft',
  CACHE: 'enterprise_cache',
  AI_FIELDS: 'enterprise_ai_fields'
} as const;