/**
 * WAVE 0 : Génération des données Enterprise (pré-requis pour toutes les autres données)
 * 
 * Cette vague génère une entreprise de démonstration réaliste qui sera utilisée
 * comme contexte dans toutes les autres fonctionnalités de l'application.
 */

import { generateId, generateTimestamp, randomChoice } from './config';
import type { Enterprise, EnterpriseSize } from '../../src/shared/types';

/**
 * Entreprises de démonstration réalistes avec données cohérentes
 */
const DEMO_ENTERPRISES = [
  {
    name: 'TechnoSolutions France',
    sector: 'Technologies de l\'information',
    size: 'PME' as EnterpriseSize,
    revenue: 12500000, // 12.5M€
    employeeCount: 85,
    headquarters: '15 Avenue des Champs-Élysées, 75008 Paris, France',
    website: 'https://www.technosolutions-france.com',
    description: 'TechnoSolutions France est une société de conseil en transformation digitale spécialisée dans les solutions cloud AWS. Fondée en 2015, l\'entreprise accompagne les PME et ETI dans leur migration vers le cloud et leur transformation numérique. Avec une équipe de 85 consultants experts, TechnoSolutions France a réalisé plus de 200 projets de migration cloud et obtenu plusieurs certifications AWS Partner.',
    isAIGenerated: false,
    aiGeneratedFields: []
  },
  {
    name: 'CloudFirst Consulting',
    sector: 'Conseil et services professionnels',
    size: 'ETI' as EnterpriseSize,
    revenue: 45000000, // 45M€
    employeeCount: 320,
    headquarters: '42 Rue de la Paix, 69003 Lyon, France',
    website: 'https://www.cloudfirst-consulting.fr',
    description: 'CloudFirst Consulting est un cabinet de conseil spécialisé dans l\'accompagnement des entreprises vers le cloud-native. Créée en 2012, l\'entreprise s\'est imposée comme un leader français de la transformation cloud avec des expertises reconnues en architecture serverless, conteneurs et DevOps. L\'entreprise compte 320 collaborateurs répartis sur 5 bureaux en France et a accompagné plus de 500 clients dans leur transformation digitale.',
    isAIGenerated: false,
    aiGeneratedFields: []
  },
  {
    name: 'DataFlow Analytics',
    sector: 'Intelligence artificielle',
    size: 'PME' as EnterpriseSize,
    revenue: 8200000, // 8.2M€
    employeeCount: 45,
    headquarters: '28 Boulevard Saint-Germain, 75005 Paris, France',
    website: 'https://www.dataflow-analytics.com',
    description: 'DataFlow Analytics est une startup française spécialisée dans les solutions d\'analytics et d\'intelligence artificielle sur AWS. Fondée en 2018 par d\'anciens ingénieurs de grandes entreprises tech, l\'entreprise développe des plateformes de données en temps réel pour les secteurs de la finance, de la santé et du retail. Avec 45 data scientists et ingénieurs, DataFlow Analytics a levé 15M€ en série A et compte parmi ses clients plusieurs licornes françaises.',
    isAIGenerated: false,
    aiGeneratedFields: []
  }
];

/**
 * Génère une entreprise de démonstration
 * 
 * @param index Index de l'entreprise à générer (0-2)
 * @returns Enterprise générée
 */
export function generateDemoEnterprise(index: number = 0): Enterprise {
  const template = DEMO_ENTERPRISES[index % DEMO_ENTERPRISES.length];
  const timestamp = generateTimestamp();
  
  return {
    id: generateId(),
    name: template.name,
    sector: template.sector,
    size: template.size,
    revenue: template.revenue,
    revenueCurrency: 'EUR',
    employeeCount: template.employeeCount,
    headquarters: template.headquarters,
    website: template.website,
    description: template.description,
    isAIGenerated: template.isAIGenerated,
    aiGeneratedFields: template.aiGeneratedFields,
    createdAt: timestamp,
    updatedAt: timestamp,
    createdBy: 'demo-script',
    updatedBy: 'demo-script'
  };
}

/**
 * Génère l'entreprise par défaut pour la démonstration
 * Utilise TechnoSolutions France comme entreprise de référence
 */
export function generateDefaultDemoEnterprise(): Enterprise {
  return generateDemoEnterprise(0);
}

/**
 * Génère une entreprise avec des données cohérentes pour un secteur donné
 * 
 * @param sector Secteur d'activité souhaité
 * @returns Enterprise générée pour ce secteur
 */
export function generateEnterpriseForSector(sector: string): Enterprise {
  // Trouve l'entreprise qui correspond le mieux au secteur
  const matchingEnterprise = DEMO_ENTERPRISES.find(e => 
    e.sector.toLowerCase().includes(sector.toLowerCase()) ||
    sector.toLowerCase().includes(e.sector.toLowerCase())
  );
  
  if (matchingEnterprise) {
    const index = DEMO_ENTERPRISES.indexOf(matchingEnterprise);
    return generateDemoEnterprise(index);
  }
  
  // Si aucune correspondance, utilise l'entreprise par défaut
  return generateDefaultDemoEnterprise();
}

/**
 * Valide qu'une entreprise de démonstration est cohérente
 * 
 * @param enterprise Enterprise à valider
 * @returns true si l'entreprise est valide
 */
export function validateDemoEnterprise(enterprise: Enterprise): boolean {
  // Vérifications de base
  if (!enterprise.name || enterprise.name.length < 2) {
    console.error('❌ Nom d\'entreprise invalide:', enterprise.name);
    return false;
  }
  
  if (enterprise.website && !enterprise.website.match(/^https?:\/\/.+/)) {
    console.error('❌ URL de site web invalide:', enterprise.website);
    return false;
  }
  
  if (enterprise.revenue && (enterprise.revenue < 0 || enterprise.revenue > 999999999999)) {
    console.error('❌ Chiffre d\'affaires invalide:', enterprise.revenue);
    return false;
  }
  
  if (enterprise.employeeCount !== undefined && (enterprise.employeeCount < 1 || enterprise.employeeCount > 10000000)) {
    console.error('❌ Nombre d\'employés invalide:', enterprise.employeeCount);
    return false;
  }
  
  // Vérification de cohérence taille/CA/employés
  if (enterprise.size && enterprise.revenue && enterprise.employeeCount) {
    const isCoherent = validateSizeCoherence(enterprise.size, enterprise.revenue, enterprise.employeeCount);
    if (!isCoherent) {
      console.warn('⚠️  Incohérence détectée entre taille, CA et nombre d\'employés pour:', enterprise.name);
      // On ne bloque pas, juste un warning
    }
  }
  
  return true;
}

/**
 * Valide la cohérence entre la taille déclarée et les métriques
 */
function validateSizeCoherence(size: EnterpriseSize, revenue: number, employeeCount: number): boolean {
  switch (size) {
    case 'TPE':
      return employeeCount < 10 && revenue < 2000000;
    case 'PME':
      return employeeCount >= 10 && employeeCount < 250 && revenue < 50000000;
    case 'ETI':
      return employeeCount >= 250 && employeeCount < 5000 && revenue < 1500000000;
    case 'Grande Entreprise':
      return employeeCount >= 5000 || revenue >= 1500000000;
    default:
      return true;
  }
}

/**
 * Statistiques des entreprises de démonstration
 */
export function getDemoEnterpriseStats(): {
  total: number;
  bySector: Record<string, number>;
  bySize: Record<string, number>;
  totalRevenue: number;
  totalEmployees: number;
} {
  const enterprises = DEMO_ENTERPRISES;
  
  const bySector = enterprises.reduce((acc, e) => {
    acc[e.sector] = (acc[e.sector] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const bySize = enterprises.reduce((acc, e) => {
    acc[e.size] = (acc[e.size] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const totalRevenue = enterprises.reduce((sum, e) => sum + e.revenue, 0);
  const totalEmployees = enterprises.reduce((sum, e) => sum + e.employeeCount, 0);
  
  return {
    total: enterprises.length,
    bySector,
    bySize,
    totalRevenue,
    totalEmployees
  };
}

/**
 * Génère des variantes d'une entreprise pour les tests
 * Utile pour tester différents scénarios (avec/sans IA, différentes tailles, etc.)
 */
export function generateEnterpriseVariants(): Enterprise[] {
  const variants: Enterprise[] = [];
  
  // Variante 1: Entreprise complète (par défaut)
  variants.push(generateDefaultDemoEnterprise());
  
  // Variante 2: Entreprise avec données IA
  const aiEnterprise = generateDemoEnterprise(1);
  aiEnterprise.isAIGenerated = true;
  aiEnterprise.aiGeneratedFields = ['sector', 'description', 'website'];
  variants.push(aiEnterprise);
  
  // Variante 3: Entreprise minimale (nom seulement)
  const minimalEnterprise = generateDemoEnterprise(2);
  minimalEnterprise.sector = undefined;
  minimalEnterprise.size = undefined;
  minimalEnterprise.revenue = undefined;
  minimalEnterprise.employeeCount = undefined;
  minimalEnterprise.headquarters = undefined;
  minimalEnterprise.website = undefined;
  minimalEnterprise.description = undefined;
  variants.push(minimalEnterprise);
  
  return variants;
}