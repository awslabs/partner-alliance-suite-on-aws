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
  'Non-Profit',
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
  } catch {
    return false;
  }
}

/**
 * Génère un ID unique
 */
export function generateId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : 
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
