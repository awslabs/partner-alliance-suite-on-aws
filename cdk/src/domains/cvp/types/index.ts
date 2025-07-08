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

// ============================================================================
// WORKING BACKWARDS ANALYSIS TYPES
// ============================================================================

/**
 * Working Backwards Question - Les 5 questions de la méthodologie Working Backwards
 */
export type WorkingBackwardsQuestion =
  | 'customer'      // 1. Qui est le client?
  | 'problem'       // 2. Quel est le problème / l'opportunité ?
  | 'big_idea'      // 3. Quelle est la grande idée ?
  | 'validation'    // 4. Comment est-ce que l'on sait ce que veut le client ?
  | 'experience';   // 5. A quoi ressemble l'expérience client ?

/**
 * Working Backwards Post-it - Un post-it dans l'analyse
 */
export interface WorkingBackwardsPostIt extends BaseEntity {
  content: string;                    // Contenu libre du post-it
  question: WorkingBackwardsQuestion; // Question associée
  votes: number;                      // Nombre de votes (pour la couleur)
  position: {                         // Position dans la colonne
    x: number;
    y: number;
  };
  connections: string[];              // IDs des post-its liés (seulement vers les questions suivantes)
  stackParentId?: string;             // ID du post-it parent si empilé
  stackChildren: string[];            // IDs des post-its enfants empilés
  stackOrder: number;                 // Ordre dans la pile (0 = dessus)
  connectionsRight: string[];         // IDs des post-its connectés à droite
  connectionsLeft: string[];          // IDs des post-its connectés à gauche
}

/**
 * Working Backwards Analysis - Analyse complète Working Backwards
 */
export interface WorkingBackwardsAnalysis extends BaseEntity {
  cvpId: string;                                    // ID de la CVP associée
  title: string;                                    // Titre de l'analyse
  description?: string;                             // Description optionnelle
  postIts: WorkingBackwardsPostIt[];               // Liste des post-its
  currentStep: WorkingBackwardsQuestion;           // Étape actuelle (pour l'affichage séquentiel)
  isCompleted: boolean;                            // Analyse terminée ou non
}

/**
 * Create Working Backwards Analysis Request
 */
export interface CreateWorkingBackwardsAnalysisRequest {
  cvpId: string;
  title: string;
  description?: string;
}

/**
 * Update Working Backwards Analysis Request
 */
export interface UpdateWorkingBackwardsAnalysisRequest extends Partial<CreateWorkingBackwardsAnalysisRequest> {
  id: string;
  postIts?: WorkingBackwardsPostIt[];
  currentStep?: WorkingBackwardsQuestion;
  isCompleted?: boolean;
}

/**
 * Create Working Backwards Post-it Request
 */
export interface CreateWorkingBackwardsPostItRequest {
  analysisId: string;
  content: string;
  question: WorkingBackwardsQuestion;
  position: {
    x: number;
    y: number;
  };
  stackParentId?: string;
  stackChildren?: string[];
  stackOrder?: number;
  connectionsRight?: string[];
  connectionsLeft?: string[];
}

/**
 * Update Working Backwards Post-it Request
 */
export interface UpdateWorkingBackwardsPostItRequest extends Partial<CreateWorkingBackwardsPostItRequest> {
  id: string;
  votes?: number;
  connections?: string[];
  stackParentId?: string;
  stackChildren?: string[];
  stackOrder?: number;
  connectionsRight?: string[];
  connectionsLeft?: string[];
}

/**
 * Working Backwards Analysis Query Parameters
 */
export interface WorkingBackwardsAnalysisQueryParams {
  cvpId?: string;
  search?: string;
  isCompleted?: boolean;
  sortBy?: 'title' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

/**
 * Constantes pour les questions Working Backwards
 */
export const WORKING_BACKWARDS_QUESTIONS = [
  {
    value: 'customer' as const,
    label: 'Qui est le client?',
    order: 1,
    description: 'Définir clairement qui est le client cible'
  },
  {
    value: 'problem' as const,
    label: 'Quel est le problème / l\'opportunité ?',
    order: 2,
    description: 'Identifier le problème ou l\'opportunité à adresser'
  },
  {
    value: 'big_idea' as const,
    label: 'Quelle est la grande idée ?',
    order: 3,
    description: 'Définir la solution ou l\'idée principale'
  },
  {
    value: 'validation' as const,
    label: 'Comment est-ce que l\'on sait ce que veut le client ?',
    order: 4,
    description: 'Méthodes de validation et de feedback client'
  },
  {
    value: 'experience' as const,
    label: 'A quoi ressemble l\'expérience client ?',
    order: 5,
    description: 'Description de l\'expérience utilisateur finale'
  }
] as const;