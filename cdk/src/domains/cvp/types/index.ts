import { BaseEntity } from '../../../shared/types';

// ============================================================================
// CVP (CUSTOMER VALUE PROPOSITION) DOMAIN TYPES
// ============================================================================

/**
 * CVP Status - Statut d'une proposition de valeur client
 */
export type CVPStatus = 'draft' | 'active' | 'inactive' | 'archived';

/**
 * Customer Value Proposition - Proposition de valeur pour le client
 */
export interface CVP extends BaseEntity {
  title: string;                    // Titre de la CVP (obligatoire)
  packagedOfferingId?: string;      // Rattachement à une offre packagée (optionnel)
  status: CVPStatus;                // Statut de la CVP
}

/**
 * Create CVP Request - Données pour créer une nouvelle CVP
 */
export interface CreateCVPRequest {
  title: string;
  packagedOfferingId?: string;
  status: CVPStatus;
}

/**
 * Update CVP Request - Données pour mettre à jour une CVP
 */
export interface UpdateCVPRequest extends Partial<CreateCVPRequest> {
  id: string;
}

/**
 * CVP List Response - Réponse pour la liste des CVP
 */
export interface CVPListResponse {
  items: CVP[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

/**
 * CVP Stats Response - Statistiques des CVP
 */
export interface CVPStatsResponse {
  total: number;
  active: number;
  draft: number;
  inactive: number;
  archived: number;
}

/**
 * Constantes pour les statuts de CVP
 */
export const CVP_STATUSES: CVPStatus[] = ['draft', 'active', 'inactive', 'archived'];

/**
 * Validation des données CVP
 */
export const CVP_VALIDATION = {
  title: {
    minLength: 3,
    maxLength: 200,
    required: true
  }
} as const;