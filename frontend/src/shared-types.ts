  import { _, t } from '$lib/i18n';;
import { get } from 'svelte/store';
// ============================================================================
// TYPES PARTAGÉS - SOURCE UNIQUE DE VÉRITÉ
// ============================================================================
// Ce fichier définit les types de données utilisés par :
// - Backend (CDK/Lambda)
// - Frontend (Svelte)
// - Scripts de test (PowerShell)
// - Documentation

// Types de base
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

// ============================================================================
// CUSTOMER REFERENCES DOMAIN - DÉFINITION CANONIQUE
// ============================================================================

/**
 * Contact Person - Informations de contact pour une référence client
 */
export interface ContactPerson {
  name: string;        // Nom complet du contact
  title: string;       // Titre/poste (ex: "CTO", "IT Director")
  email: string;       // Email de contact (validé)
  phone?: string;      // Téléphone (optionnel, format international recommandé)
}

/**
 * Customer Reference - Référence client complète
 * Représente un projet réalisé pour un client avec tous les détails
 */
export interface CustomerReference extends BaseEntity {
  // Informations client et projet
  clientName: string;           // Nom du client/entreprise
  projectName: string;          // Nom du projet
  description: string;          // Description détaillée du projet (10-2000 caractères)
  
  // Classification
  industry: string;             // Secteur d'activité (ex: "Technology", "Finance", "Healthcare")
  region: string;               // Région géographique (ex: "Europe", "North America", "APAC")
  
  // Détails techniques et résultats
  services: string[];           // Services AWS utilisés (ex: ["Lambda", "DynamoDB", "API Gateway"])
  outcomes: string[];           // Résultats obtenus (ex: ["Reduced costs by 30%", "Improved performance"])
  
  // Informations complémentaires
  testimonial?: string;         // Témoignage client (optionnel)
  contactPerson?: ContactPerson; // Contact référent (optionnel)
  
  // Métadonnées
  isPublic: boolean;            // Référence publique ou confidentielle
  tags: string[];               // Tags pour classification/recherche
  logoUrl?: string;             // URL du logo client (optionnel)
  caseStudyUrl?: string;        // URL de l'étude de cas détaillée (optionnel)
}

/**
 * Create Customer Reference Request - Données pour créer une nouvelle référence
 */
export interface CreateCustomerReferenceRequest {
  clientName: string;
  projectName: string;
  description: string;
  industry: string;
  region: string;
  services: string[];
  outcomes: string[];
  testimonial?: string;
  contactPerson?: ContactPerson;
  isPublic: boolean;
  tags: string[];
  logoUrl?: string;
  caseStudyUrl?: string;
}

/**
 * Update Customer Reference Request - Données pour mettre à jour une référence
 */
export interface UpdateCustomerReferenceRequest extends Partial<CreateCustomerReferenceRequest> {
  id: string;
}

// ============================================================================
// VALIDATION RULES - RÈGLES DE VALIDATION
// ============================================================================

export const CustomerReferenceValidation = {
  clientName: { min: 2, max: 100 },
  projectName: { min: 2, max: 200 },
  description: { min: 10, max: 2000 },
  industry: { min: 2, max: 50 },
  region: { min: 2, max: 50 },
  services: { minItems: 1 },
  outcomes: { minItems: 1 },
  tags: { maxItems: 10 },
  contactPerson: {
    name: { min: 2, max: 100 },
    title: { min: 2, max: 100 },
    email: { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    phone: { pattern: /^\+?[\d\s\-\(\)]+$/ }
  }
} as const;

// ============================================================================
// ENUMS ET CONSTANTES
// ============================================================================

/**
 * Industries communes - Liste des secteurs d'activité standards
 */
export const INDUSTRIES = [
  'Technology',
  'Finance',
  'Healthcare',
  'Retail',
  'Manufacturing',
  'Education',
  'Government',
  'Media',
  'Transportation',
  'Energy',
  'Real Estate',
  'Telecommunications',
  'Other'
] as const;

/**
 * Régions géographiques - Liste des régions standards
 */
export const REGIONS = [
  'North America',
  'Europe',
  'Asia Pacific',
  'Latin America',
  'Middle East',
  'Africa',
  'Global'
] as const;

/**
 * Services AWS communs - Liste des services AWS les plus utilisés
 */
export const AWS_SERVICES = [
  // Compute
  'EC2', 'Lambda', 'ECS', 'EKS', 'Fargate',
  // Storage
  'S3', 'EBS', 'EFS', 'FSx',
  // Database
  'RDS', 'DynamoDB', 'ElastiCache', 'Redshift', 'DocumentDB',
  // Networking
  'VPC', 'CloudFront', 'Route 53', 'API Gateway', 'Load Balancer',
  // Security
  'IAM', 'Cognito', 'WAF', 'Shield', 'KMS',
  // Analytics
  'Kinesis', 'EMR', 'Glue', 'Athena', 'QuickSight',
  // Machine Learning
  'SageMaker', 'Rekognition', 'Comprehend', 'Translate',
  // Developer Tools
  'CodePipeline', 'CodeBuild', 'CodeDeploy', 'CloudFormation',
  // Monitoring
  'CloudWatch', 'X-Ray', 'CloudTrail',
  // Other
  'SNS', 'SQS', 'EventBridge', 'Step Functions'
] as const;

// Types dérivés des constantes
export type Industry = typeof INDUSTRIES[number];
export type Region = typeof REGIONS[number];
export type AWSService = typeof AWS_SERVICES[number];

// ============================================================================
// HELPER FUNCTIONS - FONCTIONS UTILITAIRES
// ============================================================================

/**
 * Valide une adresse email
 */
export function isValidEmail(email: string): boolean {
  return CustomerReferenceValidation.contactPerson.email.pattern.test(email);
}

/**
 * Valide un numéro de téléphone
 */
export function isValidPhone(phone: string): boolean {
  return CustomerReferenceValidation.contactPerson.phone.pattern.test(phone);
}

/**
 * Valide une URL
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Génère un ID unique
 */
export function generateId(): string {
  return crypto?.randomUUID ? crypto.randomUUID() : 
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
}

/**
 * Génère un timestamp ISO
 */
export function generateTimestamp(): string {
  return new Date().toISOString();
}

// ============================================================================
// SOLUTION MATRIX ROADMAP - DÉFINITION CANONIQUE
// ============================================================================

/**
 * Roadmap Activity - Activité dans un chantier de roadmap
 */
export interface RoadmapActivity {
  id: string;
  name: string;
  startDate: string; // Format YYYY-MM-DD
  endDate: string;   // Format YYYY-MM-DD
  createdAt: string;
  createdBy: string;
}

/**
 * Roadmap Milestone - Jalon dans un chantier de roadmap
 */
export interface RoadmapMilestone {
  id: string;
  name: string;
  date: string; // Format YYYY-MM-DD
  metric?: string;
  createdAt: string;
  createdBy: string;
}

/**
 * Roadmap Workstream - Chantier de roadmap
 */
export interface RoadmapWorkstream {
  id: string;
  name: string;
  color: string; // Couleur hexadécimale
  activities: RoadmapActivity[];
  milestones: RoadmapMilestone[];
  order: number;
}

/**
 * Roadmap Configuration - Configuration complète d'une roadmap
 */
export interface RoadmapConfig {
  startQuarter: string; // Format "Q1 2026"
  endQuarter: string;   // Format "Q4 2027"
  workstreams: RoadmapWorkstream[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

/**
 * Create Roadmap Request - Données pour créer une roadmap
 */
export interface CreateRoadmapRequest {
  startQuarter: string;
  endQuarter: string;
}

/**
 * Update Roadmap Request - Données pour mettre à jour une roadmap
 */
export interface UpdateRoadmapRequest {
  startQuarter?: string;
  endQuarter?: string;
  workstreams?: RoadmapWorkstream[];
}

/**
 * Create Workstream Request - Données pour créer un chantier
 */
export interface CreateWorkstreamRequest {
  name: string;
  color?: string;
}

/**
 * Update Workstream Request - Données pour mettre à jour un chantier
 */
export interface UpdateWorkstreamRequest {
  name?: string;
  color?: string;
  order?: number;
}

/**
 * Create Activity Request - Données pour créer une activité
 */
export interface CreateActivityRequest {
  name: string;
  startDate: string;
  endDate: string;
}

/**
 * Update Activity Request - Données pour mettre à jour une activité
 */
export interface UpdateActivityRequest {
  name?: string;
  startDate?: string;
  endDate?: string;
}

/**
 * Create Milestone Request - Données pour créer un milestone
 */
export interface CreateMilestoneRequest {
  name: string;
  date: string;
  metric?: string;
}

/**
 * Update Milestone Request - Données pour mettre à jour un milestone
 */
export interface UpdateMilestoneRequest {
  name?: string;
  date?: string;
  metric?: string;
}

// ============================================================================
// ROADMAP VALIDATION RULES - RÈGLES DE VALIDATION ROADMAP
// ============================================================================

export const RoadmapValidation = {
  quarter: { pattern: /^Q[1-4] \d{4}$/ },
  workstream: {
    name: { min: 1, max: 100 },
    color: { pattern: /^#[0-9A-Fa-f]{6}$/ }
  },
  activity: {
    name: { min: 1, max: 200 },
    dateFormat: { pattern: /^\d{4}-\d{2}-\d{2}$/ }
  },
  milestone: {
    name: { min: 1, max: 200 },
    dateFormat: { pattern: /^\d{4}-\d{2}-\d{2}$/ },
    metric: { max: 100 }
  }
} as const;

/**
 * Couleurs par défaut pour les chantiers
 */
export const DEFAULT_WORKSTREAM_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Green
  '#8B5CF6', // Purple
  '#F59E0B', // Orange
  '#EF4444', // Red
  '#06B6D4', // Cyan
  '#84CC16', // Lime
  '#F97316'  // Orange-600
] as const;

/**
 * Chantiers par défaut
 */
export const DEFAULT_WORKSTREAMS = [
  { name: 'BUILD', color: '#3B82F6' },
  { name: 'SALE', color: '#10B981' },
  { name: 'SCALE', color: '#8B5CF6' },
  { name: 'APN', color: '#F59E0B' }
] as const;

/**
 * Valide un format de trimestre (ex: "Q1 2026")
 */
export function isValidQuarter(quarter: string): boolean {
  return RoadmapValidation.quarter.pattern.test(quarter);
}

/**
 * Valide une couleur hexadécimale
 */
export function isValidHexColor(color: string): boolean {
  return RoadmapValidation.workstream.color.pattern.test(color);
}

/**
 * Valide un format de date YYYY-MM-DD
 */
export function isValidDateFormat(date: string): boolean {
  return RoadmapValidation.activity.dateFormat.pattern.test(date);
}

/**
 * Compare deux trimestres pour déterminer l'ordre chronologique
 */
export function compareQuarters(quarter1: string, quarter2: string): number {
  const [q1, year1] = quarter1.split(' ');
  const [q2, year2] = quarter2.split(' ');
  
  const year1Num = parseInt(year1);
  const year2Num = parseInt(year2);
  const q1Num = parseInt(q1.substring(1));
  const q2Num = parseInt(q2.substring(1));
  
  if (year1Num !== year2Num) {
    return year1Num - year2Num;
  }
  
  return q1Num - q2Num;
}

// ============================================================================
// SOLUTION MATRIX NARRATIVE - DÉFINITION CANONIQUE
// ============================================================================

/**
 * Narrative - Récit généré pour une matrice de solutions ou un CVP
 * Représente une version spécifique d'un narrative avec son contenu et métadonnées
 */
export interface Narrative {
  id: string;                // Identifiant unique du narrative
  version: number;           // Numéro de version du narrative
  businessPlanId?: string;   // ID du business plan associé (optionnel)
  solutionMatrixId?: string; // ID de la matrice de solutions associée (optionnel)
  cvpId?: string;            // ID du CVP associé (optionnel)
  content: string;           // Contenu du narrative au format Markdown
  title?: string;            // Titre du narrative (optionnel)
  createdAt: string;         // Date de création (format ISO)
  updatedAt: string;         // Date de dernière modification (format ISO)
  createdBy: string;         // Identifiant de l'utilisateur créateur
  isGenerated: boolean;      // Indique si le narrative a été généré par IA (true) ou modifié manuellement (false)
}

/**
 * NarrativeSource - Type de source pour un narrative
 */
export type NarrativeSource = 'solution-matrix' | 'cvp' | 'business-plan';

/**
 * NarrativeMetadata - Métadonnées d'un narrative sans son contenu
 * Utilisé pour les listes et sélecteurs de versions
 */
export interface NarrativeMetadata {
  id: string;
  version: number;
  createdAt: string;
  createdBy: string;
  isGenerated: boolean;
}

/**
 * Generate Narrative Request - Données pour générer un nouveau narrative
 */
export interface GenerateNarrativeRequest {
  solutionMatrixId?: string; // ID de la matrice de solutions (mutuellement exclusif avec les autres)
  cvpId?: string;            // ID du CVP (mutuellement exclusif avec les autres)
  businessPlanId?: string;   // ID du Business Plan (mutuellement exclusif avec les autres)
  userId: string;            // ID de l'utilisateur demandant la génération
  language?: string;         // Langue pour la génération ('fr' ou 'en', défaut: 'fr')
  modelId?: string;          // ID du modèle IA à utiliser (optionnel)
  enterpriseContext?: {      // Contexte d'entreprise pour enrichir la génération
    name: string;
    sector?: string;
    size?: string;
    description?: string;
    strategy?: string;       // Stratégie d'entreprise
    revenue?: number;
    employeeCount?: number;
    website?: string;
    headquarters?: string;
  };
  context?: {                // Contexte général (pour compatibilité)
    enterprise?: {
      name: string;
      sector?: string;
      size?: string;
    };
  };
}

/**
 * Update Narrative Request - Données pour mettre à jour un narrative existant
 */
export interface UpdateNarrativeRequest {
  id: string;                // ID du narrative à mettre à jour
  content: string;           // Nouveau contenu au format Markdown
  userId: string;            // ID de l'utilisateur effectuant la mise à jour
}

/**
 * Narrative Response - Réponse API pour un narrative complet
 */
export interface NarrativeResponse {
  narrative: Narrative | null;      // Peut être null si pas de narrative
  sourceType: NarrativeSource;
  sourceName: string | null;        // Nom de la source (nom de la matrice de solutions ou du CVP)
  versions: NarrativeMetadata[]; // Liste des versions disponibles
  version?: number;          // Version du narrative (pour compatibilité)
  id?: string;              // ID du narrative (pour compatibilité)
  businessPlanId?: string;  // ID du business plan (pour compatibilité)
}

/**
 * Narrative List Response - Réponse API pour une liste de narratives
 */
export interface NarrativeListResponse {
  narratives: NarrativeMetadata[];
  sourceType: NarrativeSource;
  sourceName: string | null;
}

/**
 * Narrative Rules Configuration - Configuration des règles de narration
 */
export interface NarrativeRulesConfig {
  rules: string[];           // Liste des règles de narration
  maxLength: number;         // Longueur maximale du narrative en caractères
  format: string;            // Format du narrative (markdown)
  structure: {
    sections: {
      name: string;          // Nom de la section
      required: boolean;     // Indique si la section est obligatoire
    }[];
  };
}

// Validation pour les narratives
export const NarrativeValidation = {
  content: { 
    maxLength: 3500          // Équivalent approximatif d'une page Word avec marges étroites, police Calibri 11
  }
} as const;

// ============================================================================
// BUSINESS PLAN ET SWOT - DÉFINITION CANONIQUE
// ============================================================================

/**
 * Business Plan - Conteneur principal pour organiser l'analyse stratégique
 * Sert de point central pour regrouper SWOT, matrice des solutions, roadmap et narrative
 */
export interface BusinessPlan extends BaseEntity {
  title: string;               // Titre du Business Plan
  date: string;                // Date associée au Business Plan (format ISO)
}

/**
 * SWOT Category - Catégories d'analyse SWOT
 */
export type SwotCategory = 'strengths' | 'weaknesses' | 'opportunities' | 'threats';

/**
 * SWOT Item - Élément individuel d'analyse SWOT
 * Représente un post-it dans la grille SWOT avec son contenu et plan d'action
 */
export interface SwotItem extends BaseEntity {
  businessPlanId: string;      // ID du Business Plan parent
  category: SwotCategory;      // Catégorie SWOT
  title: string;               // Titre de l'élément
  description: string;         // Description détaillée
  actionPlan: string;          // Plan d'action (amplifier/accélérer ou adresser/mitiger)
  position: {                  // Position du post-it dans la grille
    x: number;
    y: number;
  };
}

/**
 * Create Business Plan Request - Données pour créer un nouveau Business Plan
 */
export interface CreateBusinessPlanRequest {
  title: string;
  date: string;
  userId: string;
}

/**
 * Update Business Plan Request - Données pour mettre à jour un Business Plan
 */
export interface UpdateBusinessPlanRequest {
  id: string;
  title?: string;
  date?: string;
  userId: string;
}

/**
 * Create SWOT Item Request - Données pour créer un nouvel élément SWOT
 */
export interface CreateSwotItemRequest {
  businessPlanId: string;
  category: SwotCategory;
  title: string;
  description: string;
  actionPlan: string;
  position: { x: number; y: number };
  userId: string;
}

/**
 * Update SWOT Item Request - Données pour mettre à jour un élément SWOT
 */
export interface UpdateSwotItemRequest {
  id: string;
  title?: string;
  description?: string;
  actionPlan?: string;
  position?: { x: number; y: number };
  userId: string;
}

/**
 * SWOT Analysis - Analyse SWOT complète pour un Business Plan
 * Regroupe tous les éléments SWOT organisés par catégorie
 */
export interface SwotAnalysis {
  businessPlanId: string;
  strengths: SwotItem[];
  weaknesses: SwotItem[];
  opportunities: SwotItem[];
  threats: SwotItem[];
}

/**
 * Business Plan Context - Contexte complet d'un Business Plan
 * Inclut le Business Plan et tous ses éléments associés
 */
export interface BusinessPlanContext {
  businessPlan: BusinessPlan;
  swotAnalysis?: SwotAnalysis;
  solutionMatrix?: any;        // Référence à la matrice de solutions existante
  roadmap?: any;               // Référence à la roadmap existante
  narratives?: any[];          // Références aux narratives existants
}

// ============================================================================
// VALIDATION RULES - BUSINESS PLAN ET SWOT
// ============================================================================

export const BusinessPlanValidation = {
  title: { min: 2, max: 200 },
  date: { pattern: /^\d{4}-\d{2}-\d{2}$/ }  // Format ISO date (YYYY-MM-DD)
} as const;

export const SwotItemValidation = {
  title: { min: 2, max: 100 },
  description: { min: 10, max: 1000 },
  actionPlan: { min: 10, max: 1000 },
  position: {
    x: { min: 0, max: 1000 },
    y: { min: 0, max: 1000 }
  }
} as const;

// ============================================================================
// COMPLETION STATUS - INDICATEUR DE COMPLETION
// ============================================================================

/**
 * Statut de completion d'un composant SWOT
 */
export interface SwotCompletionStatus {
  status: 'empty' | 'partial' | 'complete';
  count: number;
  details: {
    strengths: number;
    weaknesses: number;
    opportunities: number;
    threats: number;
  };
}

/**
 * Statut de completion d'un composant simple (présent/absent)
 */
export interface ComponentStatus {
  status: 'present' | 'absent';
  id?: string;
}

/**
 * Statut de completion des narratives
 */
export interface NarrativeStatus {
  status: 'present' | 'absent';
  count: number;
}

/**
 * Score global de completion
 */
export interface OverallStatus {
  score: number; // 0-4 (nombre de composants complétés)
  percentage: number; // 0-100%
}

/**
 * Statut de completion complet d'un Business Plan
 */
export interface CompletionStatus {
  swot: SwotCompletionStatus;
  matrix: ComponentStatus;
  roadmap: ComponentStatus;
  narrative: NarrativeStatus;
  overall: OverallStatus;
}

/**
 * Business Plan avec son statut de completion
 */
export interface BusinessPlanWithCompletion extends BusinessPlan {
  completionStatus: CompletionStatus;
}

// ============================================================================
// TYPES ADDITIONNELS POUR LE FRONTEND
// ============================================================================

/**
 * Business Plan avec relations complètes
 */
export interface BusinessPlanWithRelations extends BusinessPlan {
  name?: string;
  createdBy?: string;
  swot?: SwotAnalysis;
  swotItems?: SwotItem[];
  solutionMatrix?: SolutionMatrix | null;
  roadmap?: RoadmapConfig | null;
  narratives?: Narrative[];
}

/**
 * Solution Matrix - Matrice de solutions
 */
export interface SolutionMatrix extends BaseEntity {
  businessPlanId: string;
  title: string;
  description?: string;
  data?: any;
}

/**
 * Statut de completion pour Business Plan
 */
export interface BusinessPlanCompletionStatus {
  swot: SwotCompletionStatus;
  matrix: ComponentStatus;
  roadmap: ComponentStatus;
  narrative: NarrativeStatus;
  overall: OverallStatus;
}

/**
 * Navigation Context
 */
export interface NavigationContext {
  businessPlanId: string;
  returnUrl: string;
}

/**
 * Business Plan Context pour navigation
 */
export interface BusinessPlanContext extends NavigationContext {
  activeTab: string;
  timestamp: number;
}

/**
 * SWOT Response avec structure organisée
 */
export interface SwotResponse {
  businessPlanId: string;
  items: SwotItem[];
  itemsByCategory: {
    strengths: SwotItem[];
    weaknesses: SwotItem[];
    opportunities: SwotItem[];
    threats: SwotItem[];
  };
}

// ============================================================================
// ENTERPRISE DOMAIN
// ============================================================================

/**
 * Enterprise Size - Taille de l'entreprise (valeurs numériques universelles)
 * Valeurs basées sur le nombre d'employés (standard européen)
 */
export type EnterpriseSize = '1-10' | '11-250' | '251-5000' | '5000+';

/**
 * Enterprise - Informations de l'entreprise utilisateur
 * Une seule entreprise par utilisateur dans le système
 */
export interface Enterprise extends BaseEntity {
  name: string;                    // Nom de l'entreprise (obligatoire)
  sector?: string;                 // Secteur d'activité
  size?: EnterpriseSize;          // Taille de l'entreprise
  revenue?: number;               // Chiffre d'affaires en euros
  revenueCurrency?: string;       // Devise du chiffre d'affaires (défaut: EUR)
  employeeCount?: number;         // Nombre d'employés
  headquarters?: string;          // Siège social (adresse complète)
  website?: string;               // Site web (URL validée)
  description?: string;           // Description de l'entreprise
  strategy?: string;              // Stratégie d'entreprise
  isAIGenerated?: boolean;        // Indique si créé avec l'IA
  aiGeneratedFields?: string[];   // Champs trouvés par l'IA (bleu)
  aiNotFoundFields?: string[];    // Champs non trouvés par l'IA (jaune)
}

/**
 * Create Enterprise Request - Données pour créer une nouvelle entreprise
 */
export interface CreateEnterpriseRequest {
  name: string;                   // Nom obligatoire
  sector?: string;
  size?: EnterpriseSize;
  revenue?: number;
  revenueCurrency?: string;
  employeeCount?: number;
  headquarters?: string;
  website?: string;
  description?: string;
  strategy?: string;              // Stratégie d'entreprise
}

/**
 * Update Enterprise Request - Données pour mettre à jour une entreprise
 */
export interface UpdateEnterpriseRequest extends Partial<CreateEnterpriseRequest> {
  // Tous les champs sont optionnels pour la mise à jour
}

/**
 * AI Populate Request - Requête pour le pré-peuplement IA
 */
export interface AIPopulateRequest {
  companyName: string;            // Nom de l'entreprise à rechercher
}

/**
 * AI Populate Response - Réponse du service de pré-peuplement IA
 */
export interface AIPopulateResponse {
  success: boolean;
  data?: {
    sector?: string;
    size?: EnterpriseSize;
    description?: string;
    website?: string;
    headquarters?: string;
    strategy?: string;
    estimatedRevenue?: number;
    estimatedEmployees?: number;
  };
  error?: string;
  fieldsPopulated?: string[];     // Liste des champs pré-remplis
}

/**
 * Constantes pour les tailles d'entreprise (valeurs numériques universelles)
 * Basées sur le nombre d'employés selon les standards européens
 */
export const ENTERPRISE_SIZES: { value: EnterpriseSize; label: string; description: string }[] = [
  { 
    value: '1-10', 
    label: '1-10 employés', 
    description: 'Très petite entreprise' 
  },
  { 
    value: '11-250', 
    label: '11-250 employés', 
    description: 'Petite et moyenne entreprise' 
  },
  { 
    value: '251-5000', 
    label: '251-5000 employés', 
    description: "Translation: domains.common.general.entrepriseDeTailleIntermDi" 
  },
  { 
    value: '5000+', 
    label: '5000+ employés', 
    description: 'Grande entreprise' 
  }
];

/**
 * Secteurs d'activité prédéfinis
 */
export const ENTERPRISE_SECTORS = [
  // Secteurs technologiques
  "Translation: domains.common.general.technologiesDeLInformation",
  'Logiciels et services informatiques',
  'Télécommunications',
  'Intelligence artificielle',
  'Cybersécurité',
  'Cloud computing',
  'Fintech',
  'E-commerce',
  
  // Secteurs financiers
  'Banque et finance',
  'Assurance',
  'Gestion d\'actifs',
  'Services financiers',
  
  // Secteurs industriels
  'Industrie manufacturière',
  'Automobile',
  'Aéronautique et spatial',
  'Énergie et utilities',
  'Pétrole et gaz',
  'Chimie et pharmacie',
  'Agroalimentaire',
  
  // Secteurs de services
  'Conseil et services professionnels',
  'Ressources humaines',
  'Marketing et communication',
  'Transport et logistique',
  'Immobilier',
  'Tourisme et hôtellerie',
  "Translation: domains.common.general.commerceDeDTail",
  
  // Secteurs publics et sociaux
  'Santé et médical',
  'Éducation et formation',
  'Administration publique',
  'Défense et sécurité',
  'Associations et ONG',
  
  // Secteurs créatifs
  'Médias et divertissement',
  'Arts et culture',
  'Sport et loisirs',
  
  // Autres
  'Agriculture',
  'Construction et BTP',
  'Environnement et développement durable',
  'Recherche et développement',
  'Autre'
] as const;

/**
 * Validation des données Enterprise
 */
export const ENTERPRISE_VALIDATION = {
  name: { 
    minLength: 2, 
    maxLength: 200, 
    required: true 
  },
  sector: { 
    maxLength: 100 
  },
  website: { 
    pattern: /^https?:\/\/.+/,
    message: 'L\'URL doit commencer par http:// ou https://'
  },
  description: { 
    maxLength: 1000 
  },
  revenue: { 
    min: 0, 
    max: 999999999999 // 999 milliards max
  },
  employeeCount: { 
    min: 1, 
    max: 10000000 // 10 millions max
  },
  headquarters: {
    maxLength: 500
  }
} as const;


