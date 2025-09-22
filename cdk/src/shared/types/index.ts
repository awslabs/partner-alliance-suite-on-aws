// ============================================================================
// TYPES CENTRALISÉS - API ET DATA ALIGNÉS
// ============================================================================

// Types communs
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

// ============================================================================
// CUSTOMER REFERENCES DOMAIN
// ============================================================================

/**
 * Customer Reference Status - Statut d'une référence client
 */
export type CustomerReferenceStatus = 'active' | 'inactive' | 'pending' | 'archived';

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
  status: CustomerReferenceStatus; // Statut de la référence (active, inactive, pending, archived)
  isPublic: boolean;            // Référence publique ou confidentielle
  publishedDate?: string;       // Date de publication (ISO string, optionnel)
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
  status: CustomerReferenceStatus;
  isPublic: boolean;
  publishedDate?: string;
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
// PACKAGED OFFERINGS DOMAIN
// ============================================================================

/**
 * Packaged Offering Status - Statut d'une offre packagée pour gérer son cycle de vie
 */
export type PackagedOfferingStatus =
  | 'draft'        // Brouillon - En cours de création/modification
  | 'review'       // En révision - Prêt pour validation
  | 'active'       // Actif - Disponible pour les clients
  | 'inactive'     // Inactif - Temporairement indisponible
  | 'deprecated'   // Déprécié - Remplacé par une nouvelle version
  | 'archived';    // Archivé - Conservé pour historique

export interface PackagedOffering extends BaseEntity {
  name: string;
  description: string;
  category: string;
  subcategory?: string;
  services: string[];
  features: string[];
  benefits: string[];
  targetAudience: string[];
  prerequisites: string[];
  deliverables: string[];
  duration: {
    min: number;
    max: number;
    unit: 'days' | 'weeks' | 'months' | 'tbd';
  };
  pricing: {
    model: 'fixed' | 'hourly' | 'monthly' | 'custom';
    amount?: number;
    currency?: string;
    description?: string;
  };
  status: PackagedOfferingStatus;
  tags: string[];
  documentationUrl?: string;
  salesSheetUrl?: string;
  
  // Relations avec les références clients
  primaryCustomerReferenceId?: string; // ID de la référence client principale (optionnel)
  customerReferenceIds: string[]; // IDs des CustomerReference existantes
  
  // APN Information (optionnel)
  apn?: {
    ftr?: boolean; // Foundational Technical Review
    fieldReadyKit?: {
      salesKitUrl?: string; // URL du Sales Kit (privée)
      techKitUrl?: string;  // URL du Tech Kit (privée)
    };
    solutionId?: string; // S-ID - Solution ID donné par l'APN
  };
}

export interface CreatePackagedOfferingRequest {
  name: string;
  description: string;
  category: string;
  subcategory?: string;
  services: string[];
  features: string[];
  benefits: string[];
  targetAudience: string[];
  prerequisites: string[];
  deliverables: string[];
  duration: {
    min: number;
    max: number;
    unit: 'days' | 'weeks' | 'months' | 'tbd';
  };
  pricing: {
    model: 'fixed' | 'hourly' | 'monthly' | 'custom';
    amount?: number;
    currency?: string;
    description?: string;
  };
  status: PackagedOfferingStatus;
  tags: string[];
  documentationUrl?: string;
  salesSheetUrl?: string;
  
  // Relations avec les références clients
  primaryCustomerReferenceId?: string; // ID de la référence client principale (optionnel)
  customerReferenceIds: string[];
  
  // APN Information (optionnel)
  apn?: {
    ftr?: boolean; // Foundational Technical Review
    fieldReadyKit?: {
      salesKitUrl?: string; // URL du Sales Kit (privée)
      techKitUrl?: string;  // URL du Tech Kit (privée)
    };
    solutionId?: string; // S-ID - Solution ID donné par l'APN
  };
}

export interface UpdatePackagedOfferingRequest extends Partial<CreatePackagedOfferingRequest> {
  id: string;
}

// ============================================================================
// APN DESIGNATIONS DOMAIN - NOUVEAU MODÈLE
// ============================================================================

/**
 * Type de désignation APN
 */
export type APNDesignationType = 'Competency' | 'Service Delivery' | 'MSP' | 'Service Ready';

/**
 * Statut d'avancement d'une désignation APN
 */
export type APNDesignationStatus = 
  | 'à démarrer'     // Pas encore commencé
  | 'en cours'       // En cours de passage
  | 'soumise'        // Soumise pour validation
  | 'passée'         // Obtenue avec succès
  | 'archivée';      // Archivée (expirée ou abandonnée)

/**
 * Désignation APN - Nouveau modèle selon vos spécifications
 */
export interface APNDesignation extends BaseEntity {
  nom: string;                           // Nom de la désignation
  type: APNDesignationType;              // Type : Competency, Service Delivery, MSP ou Service Ready
  designation: string;                   // La désignation spécifique (ex: "Migration Competency")
  statut: APNDesignationStatus;          // Statut d'avancement
  dateObtention?: string;                // Date d'obtention (ISO string, optionnel)
  dateRenouvellement?: string;           // Date de renouvellement (ISO string, optionnel)
  
  // Relations avec les références clients (jusqu'à 4)
  customerReferenceIds: string[];        // IDs des CustomerReference (max 4)
  
  // Relation avec une offre packagée (une seule)
  packagedOfferingId?: string;           // ID de l'offre packagée associée (optionnel)
}

/**
 * Constantes pour les types de désignations APN
 */
export const APN_DESIGNATION_TYPES: { value: APNDesignationType; label: string }[] = [
  { value: 'Competency', label: 'Competency' },
  { value: 'Service Delivery', label: 'Service Delivery' },
  { value: 'MSP', label: 'MSP' },
  { value: 'Service Ready', label: 'Service Ready' }
];

/**
 * Constantes pour les statuts de désignations APN
 */
export const APN_DESIGNATION_STATUSES: { 
  value: APNDesignationStatus; 
  label: string; 
  color: string; 
  description: string 
}[] = [
  { 
    value: 'à démarrer', 
    label: 'À démarrer', 
    color: 'gray', 
    description: 'Désignation pas encore commencée' 
  },
  { 
    value: 'en cours', 
    label: 'En cours', 
    color: 'blue', 
    description: 'Passage de la désignation en cours' 
  },
  { 
    value: 'soumise', 
    label: 'Soumise', 
    color: 'yellow', 
    description: 'Soumise pour validation AWS' 
  },
  { 
    value: 'passée', 
    label: 'Passée', 
    color: 'green', 
    description: 'Désignation obtenue avec succès' 
  },
  { 
    value: 'archivée', 
    label: 'Archivée', 
    color: 'red', 
    description: 'Désignation archivée (expirée ou abandonnée)' 
  }
];

/**
 * Liste des désignations disponibles par type
 */
export const AVAILABLE_DESIGNATIONS: Record<APNDesignationType, string[]> = {
  'Competency': [
    'Migration Competency',
    'Data & Analytics Competency',
    'Machine Learning Competency',
    'DevOps Competency',
    'Security Competency',
    'Networking Competency',
    'Storage Competency',
    'Database Competency',
    'Containers Competency',
    'Serverless Competency',
    'IoT Competency',
    'SAP Competency',
    'Microsoft Workloads Competency',
    'VMware Cloud on AWS Competency',
    'Oracle Competency',
    'Mainframe Modernization Competency',
    'Digital Customer Experience Competency',
    'Digital Workplace Competency',
    'Advertising & Marketing Technology Competency',
    'Smart Cities Competency',
    'Industrial Software Competency',
    'Financial Services Competency',
    'Healthcare Competency',
    'Education Competency',
    'Retail Competency',
    'Government Competency',
    'Automotive Competency',
    'Energy Competency',
    'Media & Entertainment Competency',
    'Travel & Hospitality Competency',
    'Life Sciences Competency'
  ],
  'Service Delivery': [
    'Migration Consulting Services',
    'Application Development Services',
    'DevOps Implementation Services',
    'Data Analytics Consulting Services',
    'Security Assessment Services',
    'Cloud Architecture Services',
    'Training & Education Services',
    'Support Services'
  ],
  'Service Ready': [
    'Well-Architected Review',
    'Migration Readiness Assessment',
    'Security Assessment',
    'Cost Optimization Assessment',
    'Performance Efficiency Assessment'
  ],
  'MSP': [
    'Managed Service Provider (MSP)'
  ]
};

/**
 * Requête de création d'une désignation APN
 */
export interface CreateAPNDesignationRequest {
  nom: string;
  type: APNDesignationType;
  designation: string;
  statut: APNDesignationStatus;
  dateObtention?: string;
  dateRenouvellement?: string;
  
  // Relations avec les références clients (jusqu'à 4)
  customerReferenceIds?: string[];       // IDs des CustomerReference (max 4, optionnel)
  
  // Relation avec une offre packagée (une seule)
  packagedOfferingId?: string;           // ID de l'offre packagée associée (optionnel)
}

/**
 * Requête de mise à jour d'une désignation APN
 */
export interface UpdateAPNDesignationRequest extends Partial<CreateAPNDesignationRequest> {
  id: string;
}

// ============================================================================
// SOLUTION MATRIX DOMAIN
// ============================================================================

/**
 * Solution Matrix Status - Statut d'une matrice de solutions
 */
export type SolutionMatrixStatus = 'draft' | 'published' | 'archived';

/**
 * Linked Entity - Entité liée dans une cellule de matrice
 */
export interface LinkedEntity {
  type: 'customer-reference' | 'packaged-offering';
  id: string;                   // ID de l'entité liée
  displayName?: string;         // Nom d'affichage optionnel (cache)
  addedAt: string;             // Date d'ajout du lien
  addedBy: string;             // Utilisateur qui a ajouté le lien
}

/**
 * Cell Content - Contenu hybride d'une cellule de matrice
 */
export interface CellContent {
  // Contenu personnalisé
  customText?: string;           // Texte libre saisi par l'utilisateur
  customNote?: string;          // Note/commentaire additionnel
  
  // Liens vers entités existantes
  linkedReferences: LinkedEntity[];  // Références clients liées
  linkedOfferings: LinkedEntity[];   // Offres packagées liées
  
  // Métadonnées
  lastUpdated: string;
  updatedBy: string;
}

/**
 * Matrix Cell - Cellule individuelle de la matrice
 */
export interface MatrixCell {
  verticalIndex: number;         // Index dans le tableau verticals
  horizontalIndex: number;       // Index dans le tableau horizontals
  content: CellContent;          // Contenu hybride de la cellule
}

/**
 * Voting Data - Données de vote pour les lignes et colonnes
 */
export interface VotingData {
  verticalVotes: number[];       // Votes pour chaque colonne (industrie/vertical)
  horizontalVotes: number[];     // Votes pour chaque ligne (gamme de services/horizontal)
}

/**
 * Solution Matrix - Matrice de solutions complète
 */
export interface SolutionMatrix extends BaseEntity {
  version: number;               // Numéro de version (1, 2, 3...)
  name: string;                  // Nom de la version (ex: "Q1 2024")
  description?: string;          // Description optionnelle
  verticals: string[];           // Groupes de clients (affichés en colonnes) - ex: ["Finance", "Healthcare", "Retail"]
  horizontals: string[];         // Gammes de services (affichées en lignes) - ex: ["Data & Analytics", "Cloud Migration", "DevOps"]
  cells: MatrixCell[][];         // Matrice 2D des cellules
  voting?: VotingData;           // Données de vote (optionnel)
  roadmap?: RoadmapConfig;       // Configuration de la roadmap (optionnel)
  status: SolutionMatrixStatus;  // Statut de la matrice
  businessPlanId?: string;       // ID du Business Plan associé (optionnel)
}

/**
 * Create Solution Matrix Request - Données pour créer une nouvelle matrice
 */
export interface CreateSolutionMatrixRequest {
  name: string;
  description?: string;
  verticals: string[];           // Groupes de clients (affichés en colonnes)
  horizontals: string[];         // Gammes de services (affichées en lignes)
  status?: SolutionMatrixStatus;
}

/**
 * Update Solution Matrix Request - Données pour mettre à jour une matrice
 */
export interface UpdateSolutionMatrixRequest extends Partial<CreateSolutionMatrixRequest> {
  cells?: MatrixCell[][];
  voting?: VotingData;
}

/**
 * Update Cell Content Request - Données pour mettre à jour le contenu d'une cellule
 */
export interface UpdateCellContentRequest {
  customText?: string;
  customNote?: string;
  linkedReferences?: LinkedEntity[];
  linkedOfferings?: LinkedEntity[];
}

/**
 * Validate Links Request - Requête pour valider des liens
 */
export interface ValidateLinksRequest {
  links: LinkedEntity[];
}

/**
 * Validate Links Response - Réponse de validation des liens
 */
export interface ValidateLinksResponse {
  validLinks: LinkedEntity[];
  invalidLinks: string[];
}

/**
 * Linked Data Response - Données liées récupérées pour une matrice
 */
export interface LinkedDataResponse {
  customerReferences: CustomerReference[];
  packagedOfferings: PackagedOffering[];
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  metadata?: {
    timestamp: string;
    requestId: string;
    version: string;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

// ============================================================================
// LAMBDA EVENT TYPES
// ============================================================================

export interface APIGatewayProxyEventWithAuth {
  httpMethod: string;
  path: string;
  pathParameters: { [key: string]: string } | null;
  queryStringParameters: { [key: string]: string } | null;
  headers: { [key: string]: string };
  body: string | null;
  requestContext: {
    authorizer: {
      claims: {
        sub: string;
        email: string;
        'cognito:username': string;
        [key: string]: string;
      };
    };
    requestId: string;
    httpMethod: string;
    path: string;
  };
}

// ============================================================================
// ERROR TYPES
// ============================================================================

export class DomainError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 400,
    public details?: unknown
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, details?: unknown) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends DomainError {
  constructor(resource: string, id: string) {
    super(`${resource} with id ${id} not found`, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message: string = 'Unauthorized') {
    super(message, 'UNAUTHORIZED', 401);
    this.name = 'UnauthorizedError';
  }
}

// ============================================================================
// SOLUTION MATRIX ROADMAP DOMAIN
// ============================================================================

/**
 * Roadmap Activity - Activité dans un chantier de roadmap
 */
export interface RoadmapActivity {
  id: string;
  name: string;
  description?: string;
  startDate: string; // Format YYYY-MM-DD
  endDate: string;   // Format YYYY-MM-DD
  startQuarter: string; // Format "Q1 2026"
  endQuarter: string;   // Format "Q4 2027"
  status: 'planned' | 'in-progress' | 'completed' | 'blocked';
  createdAt: string;
  createdBy: string;
}

/**
 * Roadmap Milestone - Jalon dans un chantier de roadmap
 */
export interface RoadmapMilestone {
  id: string;
  name: string;
  description?: string;
  date: string; // Format YYYY-MM-DD
  quarter: string; // Format "Q1 2026"
  metric?: string;
  status: 'planned' | 'in-progress' | 'completed' | 'blocked';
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
 * Validation patterns pour roadmap
 */
export const ROADMAP_VALIDATION = {
  quarter: /^Q[1-4] \d{4}$/,
  dateFormat: /^\d{4}-\d{2}-\d{2}$/,
  hexColor: /^#[0-9A-Fa-f]{6}$/
} as const;

// ============================================================================
// BUSINESS PLAN DOMAIN
// ============================================================================

/**
 * Business Plan - Conteneur principal pour organiser l'analyse stratégique
 */
export interface BusinessPlan extends BaseEntity {
  title: string;                         // Titre du Business Plan
  date: string;                          // Date associée au Business Plan (format ISO)
}

/**
 * Create Business Plan Request - Données pour créer un nouveau Business Plan
 */
export interface CreateBusinessPlanRequest {
  title: string;
  date: string;
}

/**
 * Update Business Plan Request - Données pour mettre à jour un Business Plan
 */
export interface UpdateBusinessPlanRequest extends Partial<CreateBusinessPlanRequest> {
  id: string;
}

// ============================================================================
// SWOT DOMAIN
// ============================================================================

/**
 * SWOT Category - Catégories d'analyse SWOT
 */
export type SwotCategory = 'strengths' | 'weaknesses' | 'opportunities' | 'threats';

/**
 * SWOT Item - Élément individuel d'analyse SWOT
 */
export interface SwotItem extends BaseEntity {
  businessPlanId: string;                // ID du Business Plan parent
  category: SwotCategory;                // Catégorie SWOT
  title: string;                         // Titre de l'élément
  description: string;                   // Description détaillée
  actionPlan: string;                    // Plan d'action (amplifier/accélérer ou adresser/mitiger)
  position: {                            // Position du post-it dans la grille
    x: number;
    y: number;
  };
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
  position: {
    x: number;
    y: number;
  };
}

/**
 * Update SWOT Item Request - Données pour mettre à jour un élément SWOT
 */
export interface UpdateSwotItemRequest extends Partial<CreateSwotItemRequest> {
  id: string;
}

/**
 * SWOT Export Request - Données pour l'export PowerPoint
 */
export interface SwotExportRequest {
  businessPlanId: string;
}

/**
 * Constantes pour les catégories SWOT
 */
export const SWOT_CATEGORIES: { value: SwotCategory; label: string; color: string }[] = [
  { value: 'strengths', label: 'Forces', color: '#10B981' },
  { value: 'weaknesses', label: 'Faiblesses', color: '#EF4444' },
  { value: 'opportunities', label: 'Opportunités', color: '#3B82F6' },
  { value: 'threats', label: 'Risques', color: '#F59E0B' }
];

// ============================================================================
// COMPLETION STATUS DOMAIN
// ============================================================================

/**
 * SWOT Completion Status - Statut de completion de l'analyse SWOT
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
 * Component Status - Statut générique d'un composant
 */
export interface ComponentStatus {
  status: 'present' | 'absent';
  id?: string;
}

/**
 * Narrative Status - Statut des narratives
 */
export interface NarrativeStatus {
  status: 'present' | 'absent';
  count: number;
}

/**
 * Overall Status - Statut global de completion
 */
export interface OverallStatus {
  score: number;      // 0-4 (nombre de composants complétés)
  percentage: number; // 0-100%
}

/**
 * Completion Status - Statut complet de completion d'un Business Plan
 */
export interface CompletionStatus {
  swot: SwotCompletionStatus;
  matrix: ComponentStatus;
  roadmap: ComponentStatus;
  narrative: NarrativeStatus;
  overall: OverallStatus;
}

/**
 * Business Plan with Completion - Business Plan avec statut de completion
 */
export interface BusinessPlanWithCompletion extends BusinessPlan {
  completionStatus: CompletionStatus;
}

// ============================================================================
// WORKING BACKWARDS DOMAIN
// ============================================================================

/**
 * Working Backwards Question - Questions de la méthodologie Working Backwards
 */
export type WorkingBackwardsQuestion = 'customer' | 'problem' | 'big_idea' | 'validation' | 'experience';

/**
 * Working Backwards Analysis - Analyse Working Backwards complète
 */
export interface WorkingBackwardsAnalysis extends BaseEntity {
  cvpId: string;                           // ID de la CVP associée
  title: string;                           // Titre de l'analyse
  description?: string;                    // Description optionnelle
  currentStep: WorkingBackwardsQuestion;   // Étape actuelle
  status: 'draft' | 'completed' | 'archived';
}

/**
 * Working Backwards Post-It - Post-it individuel
 */
export interface WorkingBackwardsPostIt extends BaseEntity {
  analysisId: string;                      // ID de l'analyse
  content: string;                         // Contenu du post-it
  question: WorkingBackwardsQuestion;      // Question associée
  votes: number;                           // Nombre de votes
  position: { x: number; y: number };      // Position sur le board
  
  // Gestion des connexions
  connections?: string[];                  // IDs des post-its connectés (legacy)
  connectionsRight?: string[];             // IDs des post-its connectés à droite
  connectionsLeft?: string[];              // IDs des post-its connectés à gauche
  
  // Gestion des stacks
  stackParentId?: string | null;           // ID du post-it parent (si empilé)
  stackChildren?: string[];                // IDs des post-its enfants (si parent)
  stackOrder?: number;                     // Ordre dans la pile
}

/**
 * Create Working Backwards Analysis Request
 */
export interface CreateWorkingBackwardsAnalysisRequest {
  cvpId: string;
  title: string;
  description?: string;
  currentStep?: WorkingBackwardsQuestion;
}

/**
 * Update Working Backwards Analysis Request
 */
export interface UpdateWorkingBackwardsAnalysisRequest extends Partial<CreateWorkingBackwardsAnalysisRequest> {
  id: string;
  status?: 'draft' | 'completed' | 'archived';
}

/**
 * Create Working Backwards Post-It Request
 */
export interface CreateWorkingBackwardsPostItRequest {
  analysisId: string;
  content: string;
  question: WorkingBackwardsQuestion;
  position: { x: number; y: number };
}

/**
 * Update Working Backwards Post-It Request
 */
export interface UpdateWorkingBackwardsPostItRequest {
  id: string;
  content?: string;
  question?: WorkingBackwardsQuestion;
  votes?: number;
  position?: { x: number; y: number };
  connections?: string[];
  connectionsRight?: string[];
  connectionsLeft?: string[];
  stackParentId?: string | null;
  stackChildren?: string[];
  stackOrder?: number;
}

/**
 * Questions Working Backwards avec métadonnées
 */
export const WORKING_BACKWARDS_QUESTIONS = [
  {
    value: 'customer' as const,
    label: 'Qui est le client?',
    description: 'Définir clairement qui est le client cible'
  },
  {
    value: 'problem' as const,
    label: 'Quel est le problème / l\'opportunité ?',
    description: 'Identifier le problème ou l\'opportunité à adresser'
  },
  {
    value: 'big_idea' as const,
    label: 'Quelle est la grande idée ?',
    description: 'Définir la solution ou l\'idée principale'
  },
  {
    value: 'validation' as const,
    label: 'Comment est-ce que l\'on sait ce que veut le client ?',
    description: 'Méthodes de validation et de feedback client'
  },
  {
    value: 'experience' as const,
    label: 'A quoi ressemble l\'expérience client ?',
    description: 'Description de l\'expérience utilisateur finale'
  }
] as const;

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
  aiGeneratedFields?: string[];   // Champs générés par l'IA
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
    description: 'Entreprise de taille intermédiaire' 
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
  'Technologies de l\'information',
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
  'Commerce de détail',
  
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