/**
 * Types et interfaces pour le domaine des narratives
 */

export interface Narrative {
  id: string;
  version: number;
  solutionMatrixId?: string;
  cvpId?: string;
  businessPlanId?: string;     // ID du Business Plan associé (nouveau)
  content: string;
  title?: string;  // Titre personnalisé du narrative (pour CVP notamment)
  prompt?: string;  // Prompt utilisé pour générer le narrative
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  isGenerated: boolean;
}

export interface GenerateNarrativeRequest {
  solutionMatrixId?: string;
  cvpId?: string;
  businessPlanId?: string;     // ID du Business Plan (nouveau)
  userId: string;
  language?: string;           // Langue pour la génération ('fr' ou 'en')
  enterpriseContext?: EnterpriseContext;  // Contexte d'entreprise pour enrichir la génération
}

/**
 * Enterprise Context - Contexte d'entreprise pour la génération de narratives
 */
export interface EnterpriseContext {
  name: string;
  sector?: string;
  size?: string;
  description?: string;
  strategy?: string;           // Stratégie d'entreprise
  revenue?: string;
  employeeCount?: number;
  website?: string;
  headquarters?: string;
}

export interface UpdateNarrativeRequest {
  id: string;
  content: string;
  userId: string;
}

export interface NarrativeResponse {
  success: boolean;
  data?: Narrative | Narrative[];
  error?: string;
  message?: string;
}

export interface SourceData {
  id: string;
  name: string;
  description: string;
  data?: any; // Données spécifiques à la source (matrice, CVP, ou business plan)
  roadmap?: RoadmapData;
  swotAnalysis?: SwotAnalysis; // Analyse SWOT pour les business plans
  enterpriseContext?: EnterpriseContext; // Contexte d'entreprise associé
}

export interface RoadmapData {
  workstreams: Workstream[];
  milestones: Milestone[];
}

export interface Workstream {
  id: string;
  name: string;
  description: string;
  activities: Activity[];
}

export interface Activity {
  id: string;
  name: string;
  description: string;
  startDate?: string;
  endDate?: string;
}

export interface Milestone {
  id: string;
  name: string;
  description: string;
  targetDate: string;
  workstreamId: string;
}

export enum SourceType {
  SOLUTION_MATRIX = 'solution-matrix',
  CVP = 'cvp',
  BUSINESS_PLAN = 'business-plan'    // Nouveau type de source
}

export interface GenerationContext {
  sourceType: SourceType;
  sourceData: SourceData;
  config: any; // Configuration des règles de narration
}

// ============================================================================
// TYPES SWOT POUR L'INTÉGRATION NARRATIVE
// ============================================================================

/**
 * SWOT Category - Catégories d'analyse SWOT
 */
export type SwotCategory = 'strengths' | 'weaknesses' | 'opportunities' | 'threats';

/**
 * SWOT Item - Élément individuel d'analyse SWOT pour la génération de narrative
 */
export interface SwotItem {
  id: string;
  category: SwotCategory;
  title: string;
  description: string;
  actionPlan: string;
  position: { x: number; y: number };
}

/**
 * SWOT Analysis - Analyse SWOT complète organisée par catégorie
 */
export interface SwotAnalysis {
  strengths: SwotItem[];
  weaknesses: SwotItem[];
  opportunities: SwotItem[];
  threats: SwotItem[];
}

/**
 * Business Plan Data - Données d'un Business Plan pour la génération de narrative
 */
export interface BusinessPlanData {
  id: string;
  title: string;
  date: string;
  swotAnalysis?: SwotAnalysis;
  solutionMatrix?: any;
  roadmap?: RoadmapData;
}

/**
 * SWOT Integration Config - Configuration pour l'intégration SWOT dans le narrative
 */
export interface SwotIntegrationConfig {
  strengthsSection: string;      // Instructions pour la section forces
  weaknessesSection: string;     // Instructions pour la section faiblesses
  opportunitiesSection: string;  // Instructions pour la section opportunités
  threatsSection: string;        // Instructions pour la section risques
  actionPlanIntegration: boolean; // Intégrer les plans d'action
  internalExternalDistinction: boolean; // Distinguer facteurs internes/externes
}