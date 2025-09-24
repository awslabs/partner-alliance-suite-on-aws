import { _ } from '$lib/i18n';
import { get } from 'svelte/store';
// ============================================================================
// TYPES PARTAGÉS - ALIGNÉS AVEC LE BACKEND
// ============================================================================
// Ces types sont synchronisés avec cdk/src/shared/types/index.ts

// Types de base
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
// VALIDATION CONSTANTS - CONSTANTES DE VALIDATION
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

/**
 * Constantes pour les statuts d'offres packagées
 */
export const PACKAGED_OFFERING_STATUSES = [
  { value: 'draft', label: 'Brouillon', color: 'gray', description: 'En cours de création/modification' },
  { value: 'review', label: 'En révision', color: 'yellow', description: "Translation: domains.common.general.prTPourValidation" },
  { value: 'active', label: 'Actif', color: 'green', description: "Translation: domains.common.general.disponiblePourLesClients" },
  { value: 'inactive', label: 'Inactif', color: 'orange', description: 'Temporairement indisponible' },
  { value: 'deprecated', label: 'Déprécié', color: 'red', description: "Translation: domains.common.general.remplacParUneNouvelleVersi" },
  { value: 'archived', label: 'Archivé', color: 'gray', description: "Translation: domains.common.general.conservPourHistorique" }
] as const;

export interface PackagedOffering extends BaseEntity {
  name: string;
  version: string;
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

// Catégories d'offres packagées
export const PACKAGED_OFFERING_CATEGORIES = [
  { value: 'migration', label: 'Migration' },
  { value: 'modernization', label: 'Modernisation' },
  { value: 'analytics', label: 'Analytics & Data' },
  { value: 'security', label: 'Sécurité' },
  { value: 'devops', label: 'DevOps & CI/CD' },
  { value: 'ai-ml', label: 'Intelligence Artificielle & ML' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'containers', label: 'Conteneurs & Kubernetes' },
  { value: 'serverless', label: 'Serverless' },
  { value: 'networking', label: 'Réseau' },
  { value: 'monitoring', label: 'Surveillance & Monitoring' },
  { value: 'backup-dr', label: 'Sauvegarde & Reprise d\'activité' },
  { value: 'cost-optimization', label: "Translation: domains.common.general.optimisationDesCoTs" },
  { value: 'compliance', label: 'Conformité & Gouvernance' },
  { value: 'training', label: 'Formation & Accompagnement' }
] as const;

export type PackagedOfferingCategory = typeof PACKAGED_OFFERING_CATEGORIES[number]['value'];

// Types legacy conservés pour compatibilité temporaire
export type OfferingCategory = 'migration' | 'modernization' | 'analytics' | 'security' | 'devops' | 'ai-ml';
export type DeliveryMethod = 'workshop' | 'assessment' | 'implementation' | 'training' | 'consulting';
export type OfferingStatus = 'draft' | 'active' | 'deprecated' | 'archived';

export interface OfferingPricing {
  type: 'fixed' | 'hourly' | 'custom';
  amount?: number;
  currency?: string;
  description?: string;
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
  version?: string;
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
    description: "Translation: domains.common.general.dSignationEnCoursDePassag" 
  },
  { 
    value: 'soumise', 
    label: 'Soumise', 
    color: 'yellow', 
    description: "Translation: domains.common.general.soumisePourValidationAws" 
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
    description: 'Désignation archivée ou expirée' 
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
    'AWS Migration Services',
    'AWS Modernization Services',
    'AWS Data & Analytics Services',
    'AWS Security Services',
    'AWS DevOps Services',
    'AWS Machine Learning Services',
    'AWS Infrastructure Services',
    'AWS Application Services'
  ],
  'Service Ready': [
    'Well-Architected Review',
    'Migration Readiness Assessment',
    'Security Assessment',
    'Cost Optimization Assessment',
    'Performance Efficiency Assessment'
  ],
  'MSP': [
    'AWS Managed Service Provider'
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
// FORM TYPES (LEGACY - À MIGRER)
// ============================================================================

export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'multiselect' | 'date' | 'number' | 'url';
  required: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    message?: string;
  };
}

export interface DomainStats {
  customerReferences: {
    total: number;
    active: number;
    byIndustry: Record<string, number>;
  };
  packagedOfferings: {
    total: number;
    active: number;
    byCategory: Record<string, number>;
  };
  apnDesignations: {
    total: number;
    passees: number;
    enCours: number;
    aRenouveler: number;
    byType: Record<string, number>;
    byStatut: Record<string, number>;
  };
}

export interface DomainFilterOptions {
  customerReferences: {
    industry?: string[];
    services?: string[];
  };
  packagedOfferings: {
    status?: OfferingStatus[];
    category?: OfferingCategory[];
    deliveryMethod?: DeliveryMethod[];
  };
  apnDesignations: {
    statut?: APNDesignationStatus[];
    type?: APNDesignationType[];
  };
}

// ============================================================================
// CVP (CUSTOMER VALUE PROPOSITION) DOMAIN
// ============================================================================

/**
 * CVP Status - Statut d'une proposition de valeur client
 */
export type CVPStatus = 'draft' | 'active' | 'published' | 'inactive' | 'archived';

/**
 * Customer Value Proposition - Proposition de valeur pour le client
 */
export interface CVP extends BaseEntity {
  title: string;                    // Titre de la CVP (obligatoire)
  packagedOfferingId?: string;      // Rattachement à une offre packagée (optionnel)
  status: CVPStatus;                // Statut de la CVP
}

/**
 * Constantes pour les statuts de CVP
 */
export const CVP_STATUSES = [
  { value: 'draft', label: 'Brouillon', color: 'gray', description: "Translation: domains.common.general.enCoursDeCrAtion" },
  { value: 'active', label: 'Actif', color: 'green', description: 'CVP active et utilisable' },
  { value: 'inactive', label: 'Inactif', color: 'orange', description: 'CVP temporairement désactivée' },
  { value: 'archived', label: 'Archivé', color: 'red', description: 'CVP archivée' }
] as const;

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

// ============================================================================
// WORKING BACKWARDS ANALYSIS DOMAIN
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
 * Post-it Connection - Connexion entre deux post-its
 */
export interface PostItConnection extends BaseEntity {
  analysisId: string;                             // ID de l'analyse
  sourceId: string;                               // ID du post-it source
  targetId: string;                               // ID du post-it cible
}

/**
 * Working Backwards Post-it - Un post-it dans l'analyse
 */
export interface WorkingBackwardsPostIt extends BaseEntity {
  analysisId: string;                             // ID de l'analyse associée
  content: string;                    // Contenu libre du post-it
  question: WorkingBackwardsQuestion; // Question associée
  votes: number;                      // Nombre de votes (pour la couleur)
  position: {                         // Position dans la colonne
    x: number;
    y: number;
  };
  connections: string[];              // IDs des post-its liés (seulement vers les questions suivantes)
  
  // Fonctionnalité d'empilement
  stackParentId?: string;             // ID du post-it parent si empilé
  stackChildren: string[];            // IDs des post-its enfants empilés
  stackOrder: number;                 // Ordre dans la pile (0 = dessus)
  
  // Fonctionnalité de connexions directionnelles
  connectionsRight: string[];         // IDs des post-its connectés à droite (colonne suivante)
  connectionsLeft: string[];          // IDs des post-its connectés à gauche (colonne précédente)
}

/**
 * Working Backwards Analysis - Analyse complète Working Backwards
 */
export interface WorkingBackwardsAnalysis extends BaseEntity {
  cvpId: string;                                    // ID de la CVP associée
  title: string;                                    // Titre de l'analyse
  description?: string;                             // Description optionnelle
  postIts: WorkingBackwardsPostIt[];               // Liste des post-its
  connections: PostItConnection[];                  // Liste des connexions entre post-its
  currentStep: WorkingBackwardsQuestion;           // Étape actuelle (pour l'affichage séquentiel)
  isCompleted: boolean;                            // Analyse terminée ou non
}

/**
 * Constantes pour les questions Working Backwards
 */
export const WORKING_BACKWARDS_QUESTIONS = [
  {
    value: 'customer',
    label: "Translation: domains.common.general.quiEstLeClient",
    order: 1,
    description: "Translation: domains.common.general.identificationDuClientCible"
  },
  {
    value: 'problem',
    label: 'Problème/Opportunité ?',
    order: 2,
    description: 'Problème ou opportunité à adresser'
  },
  {
    value: 'big_idea',
    label: "Translation: domains.common.general.quelleEstLaGrandeIdE",
    order: 3,
    description: 'Idée principale'
  },
  {
    value: 'validation',
    label: "Translation: domains.common.general.commentEstCeQueLOnSaitC",
    order: 4,
    description: "Translation: domains.common.general.mThodesDeValidationDesBes"
  },
  {
    value: 'experience',
    label: 'A quoi ressemble l\'expérience',
    order: 5,
    description: "Translation: domains.common.general.descriptionDeLExpRienceUt"
  }
] as const;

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
}

/**
 * Create Connection Request
 */
export interface CreateConnectionRequest {
  analysisId: string;
  sourceId: string;
  targetId: string;
}

/**
 * Update Working Backwards Post-it Request
 */
export interface UpdateWorkingBackwardsPostItRequest extends Partial<CreateWorkingBackwardsPostItRequest> {
  id: string;
  votes?: number;
  connections?: string[];
  
  // Fonctionnalité d'empilement
  stackParentId?: string;
  stackChildren?: string[];
  stackOrder?: number;
  
  // Fonctionnalité de connexions directionnelles
  connectionsRight?: string[];
  connectionsLeft?: string[];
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
export interface UpdateSwotItemRequest extends Partial<Omit<CreateSwotItemRequest, 'businessPlanId'>> {
  id?: string; // Optionnel car il peut être passé séparément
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
// SOLUTION MATRIX DOMAIN
// ============================================================================

/**
 * Cell Content - Contenu d'une cellule de matrice
 */
export interface CellContent {
  customTexts: string[];                 // Textes personnalisés (au lieu de customText)
  linkedReferences: string[];            // IDs des références clients liées
  linkedOfferings: string[];             // IDs des offres packagées liées
  lastUpdated: string;                   // Date de dernière mise à jour
  updatedBy: string;                     // Utilisateur ayant fait la dernière mise à jour
}

/**
 * Matrix Cell - Cellule individuelle d'une matrice
 */
export interface MatrixCell {
  verticalIndex: number;                 // Index vertical (ligne)
  horizontalIndex: number;               // Index horizontal (colonne)
  content: CellContent;                  // Contenu de la cellule
}

/**
 * Solution Matrix - Matrice de solution complète
 */
export interface SolutionMatrix extends BaseEntity {
  businessPlanId: string;                // ID du Business Plan parent
  title: string;                         // Titre de la matrice
  description?: string;                  // Description optionnelle
  verticals: string[];                   // Labels des axes verticaux
  horizontals: string[];                 // Labels des axes horizontaux
  cells: MatrixCell[][];                 // Grille de cellules [vertical][horizontal]
  status: 'draft' | 'active' | 'archived'; // Statut de la matrice
}

/**
 * Create Solution Matrix Request
 */
export interface CreateSolutionMatrixRequest {
  businessPlanId: string;
  title: string;
  description?: string;
  verticals: string[];
  horizontals: string[];
}

/**
 * Update Solution Matrix Request
 */
export interface UpdateSolutionMatrixRequest extends Partial<CreateSolutionMatrixRequest> {
  id: string;
  cells?: MatrixCell[][];
  status?: 'draft' | 'active' | 'archived';
}

// ============================================================================
// ROADMAP DOMAIN
// ============================================================================

/**
 * Roadmap Activity Status
 */
export type RoadmapActivityStatus = 'not-started' | 'in-progress' | 'completed' | 'blocked' | 'cancelled';

/**
 * Roadmap Milestone Status
 */
export type RoadmapMilestoneStatus = 'not-started' | 'in-progress' | 'completed' | 'at-risk' | 'missed';

/**
 * Roadmap Activity - Activité dans une roadmap
 */
export interface RoadmapActivity {
  id: string;
  name: string;
  description?: string;
  startDate: string;                     // Date de début (format ISO)
  endDate: string;                       // Date de fin (format ISO)
  startQuarter: string;                  // Trimestre de début (ex: "Q1 2024")
  endQuarter: string;                    // Trimestre de fin (ex: "Q2 2024")
  status: RoadmapActivityStatus;         // Statut de l'activité
  assignee?: string;                     // Responsable assigné
  dependencies: string[];                // IDs des activités dépendantes
}

/**
 * Roadmap Milestone - Jalon dans une roadmap
 */
export interface RoadmapMilestone {
  id: string;
  name: string;
  description?: string;
  date: string;                          // Date du jalon (format ISO)
  quarter: string;                       // Trimestre (ex: "Q1 2024")
  status: RoadmapMilestoneStatus;        // Statut du jalon
}

/**
 * Roadmap Workstream - Flux de travail dans une roadmap
 */
export interface RoadmapWorkstream {
  id: string;
  name: string;
  description?: string;
  color: string;                         // Couleur pour l'affichage
  activities: RoadmapActivity[];         // Activités du workstream
  milestones: RoadmapMilestone[];        // Jalons du workstream
}

/**
 * Roadmap - Roadmap complète
 */
export interface Roadmap extends BaseEntity {
  solutionMatrixId: string;              // ID de la matrice de solution parent
  title: string;                         // Titre de la roadmap
  description?: string;                  // Description optionnelle
  startQuarter: string;                  // Trimestre de début
  endQuarter: string;                    // Trimestre de fin
  workstreams: RoadmapWorkstream[];      // Flux de travail
  status: 'draft' | 'active' | 'completed' | 'archived'; // Statut de la roadmap
}

/**
 * Create Roadmap Request
 */
export interface CreateRoadmapRequest {
  solutionMatrixId: string;
  title: string;
  description?: string;
  startQuarter: string;
  endQuarter: string;
}

/**
 * Update Roadmap Request
 */
export interface UpdateRoadmapRequest extends Partial<CreateRoadmapRequest> {
  id: string;
  workstreams?: RoadmapWorkstream[];
  status?: 'draft' | 'active' | 'completed' | 'archived';
}