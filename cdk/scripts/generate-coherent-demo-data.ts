#!/usr/bin/env ts-node

/**
 * Script de génération de données de démonstration cohérentes
 * 
 * Ce script génère des données complètement cohérentes entre :
 * - Business Plans
 * - Éléments SWOT associés
 * - Matrices de solution liées
 * - Narratives intégrés
 * 
 * Usage: npm run generate-coherent-demo-data
 */

import { randomUUID } from 'crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, BatchWriteCommand } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';
import {
  BusinessPlan,
  SwotItem,
  SwotCategory,
  SolutionMatrix,
  MatrixCell,
  CellContent,
  LinkedEntity,
  SolutionMatrixStatus,
  RoadmapConfig,
  RoadmapWorkstream,
  RoadmapActivity,
  RoadmapMilestone,
  DEFAULT_WORKSTREAMS
} from '../src/shared/types/index';

// Configuration AWS avec profil dev
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: fromIni({ profile: 'dev' })
});

const dynamoDbClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    convertEmptyValues: true,
    removeUndefinedValues: true,
    convertClassInstanceToMap: true,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

// Noms des tables
const TABLES = {
  BUSINESS_PLANS: 'BusinessPlans',
  SWOT_ITEMS: 'Swot',
  SOLUTION_MATRIX: 'SolutionMatrix',
  NARRATIVES: 'Narratives'
};

// Utilitaires
function generateId(): string {
  try {
    return randomUUID();
  } catch {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}

function randomChoice<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function randomChoices<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, Math.min(count, array.length));
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Templates de Business Plans cohérents
const BUSINESS_PLAN_TEMPLATES = [
  {
    title: 'Expansion Cloud Services Q1 2024',
    date: '2024-03-15',
    focus: 'cloud-services',
    matrixTheme: 'Services Cloud par Secteur',
    swotContext: 'expansion des services cloud'
  },
  {
    title: 'Stratégie Data Analytics 2024-2025',
    date: '2024-02-20',
    focus: 'data-analytics',
    matrixTheme: 'Solutions Analytics par Industrie',
    swotContext: 'développement des capacités analytics'
  },
  {
    title: 'Transformation DevOps Enterprise',
    date: '2024-01-10',
    focus: 'devops',
    matrixTheme: 'DevOps par Taille d\'Entreprise',
    swotContext: 'transformation DevOps'
  },
  {
    title: 'Initiative Serverless & Containers',
    date: '2024-04-05',
    focus: 'serverless',
    matrixTheme: 'Technologies Serverless par Use Case',
    swotContext: 'adoption des technologies serverless'
  },
  {
    title: 'Programme Security & Compliance',
    date: '2024-03-01',
    focus: 'security',
    matrixTheme: 'Solutions Sécurité par Réglementation',
    swotContext: 'renforcement sécurité et compliance'
  }
];

// Templates SWOT contextualisés
const SWOT_TEMPLATES = {
  'cloud-services': {
    strengths: [
      { title: 'Expertise AWS certifiée', description: 'Équipe avec certifications AWS avancées', actionPlan: 'Maintenir et développer les certifications' },
      { title: 'Portfolio cloud mature', description: 'Solutions cloud éprouvées en production', actionPlan: 'Enrichir avec nouvelles technologies cloud' }
    ],
    weaknesses: [
      { title: 'Capacité delivery limitée', description: 'Équipe technique encore restreinte', actionPlan: 'Recruter et former de nouveaux consultants cloud' },
      { title: 'Couverture multi-cloud', description: 'Focus principalement sur AWS', actionPlan: 'Développer expertise Azure et GCP' }
    ],
    opportunities: [
      { title: 'Croissance marché cloud', description: 'Adoption accélérée post-COVID', actionPlan: 'Capitaliser avec offres adaptées' },
      { title: 'Nouvelles régions AWS', description: 'Expansion géographique AWS', actionPlan: 'Développer présence locale' }
    ],
    threats: [
      { title: 'Concurrence accrue', description: 'Nouveaux acteurs sur le marché', actionPlan: 'Différencier par expertise technique' },
      { title: 'Évolution rapide services', description: 'Nouveaux services AWS fréquents', actionPlan: 'Veille technologique continue' }
    ]
  },
  'data-analytics': {
    strengths: [
      { title: 'Expertise Big Data', description: 'Maîtrise des architectures data modernes', actionPlan: 'Développer expertise IA générative' },
      { title: 'Partenariats data', description: 'Relations avec éditeurs spécialisés', actionPlan: 'Renforcer écosystème partenaires' }
    ],
    weaknesses: [
      { title: 'Compétences ML limitées', description: 'Équipe ML encore junior', actionPlan: 'Former équipe sur ML/AI avancé' },
      { title: 'Outils propriétaires', description: 'Dépendance à certains outils', actionPlan: 'Diversifier stack technologique' }
    ],
    opportunities: [
      { title: 'IA générative boom', description: 'Explosion demande IA générative', actionPlan: 'Créer offres spécialisées GenAI' },
      { title: 'Réglementation data', description: 'Besoins compliance croissants', actionPlan: 'Développer expertise réglementaire' }
    ],
    threats: [
      { title: 'Obsolescence rapide', description: 'Technologies data évoluent vite', actionPlan: 'R&D continue et formation' },
      { title: 'Pénurie talents data', description: 'Difficulté recruter profils data', actionPlan: 'Programme formation interne' }
    ]
  },
  'devops': {
    strengths: [
      { title: 'Méthodologie DevOps mature', description: 'Processus DevOps standardisés', actionPlan: 'Automatiser davantage les processus' },
      { title: 'Outils CI/CD maîtrisés', description: 'Expertise sur stack DevOps moderne', actionPlan: 'Intégrer nouvelles pratiques GitOps' }
    ],
    weaknesses: [
      { title: 'Culture DevOps clients', description: 'Résistance changement organisationnel', actionPlan: 'Accompagnement change management' },
      { title: 'Monitoring avancé', description: 'Observabilité à améliorer', actionPlan: 'Investir dans outils observabilité' }
    ],
    opportunities: [
      { title: 'Transformation digitale', description: 'Accélération projets DevOps', actionPlan: 'Positionner sur transformations end-to-end' },
      { title: 'Platform Engineering', description: 'Émergence Platform Engineering', actionPlan: 'Développer offres platform' }
    ],
    threats: [
      { title: 'Commoditisation DevOps', description: 'DevOps devient standard', actionPlan: 'Spécialiser sur niches techniques' },
      { title: 'Outils low-code', description: 'Simplification outillage', actionPlan: 'Adapter offres aux nouveaux outils' }
    ]
  },
  'serverless': {
    strengths: [
      { title: 'Expertise Lambda avancée', description: 'Maîtrise architectures serverless', actionPlan: 'Développer patterns serverless avancés' },
      { title: 'Event-driven design', description: 'Architecture événementielle maîtrisée', actionPlan: 'Créer frameworks réutilisables' }
    ],
    weaknesses: [
      { title: 'Monitoring serverless', description: 'Observabilité complexe', actionPlan: 'Investir dans outils spécialisés' },
      { title: 'Cold start optimization', description: 'Performance à optimiser', actionPlan: 'R&D sur optimisation performance' }
    ],
    opportunities: [
      { title: 'Serverless adoption', description: 'Croissance adoption serverless', actionPlan: 'Évangéliser architectures serverless' },
      { title: 'Edge computing', description: 'Serverless at the edge', actionPlan: 'Développer expertise edge' }
    ],
    threats: [
      { title: 'Vendor lock-in concerns', description: 'Craintes dépendance cloud', actionPlan: 'Proposer architectures multi-cloud' },
      { title: 'Complexité debugging', description: 'Debugging distribué difficile', actionPlan: 'Outillage debugging avancé' }
    ]
  },
  'security': {
    strengths: [
      { title: 'Certifications sécurité', description: 'Équipe certifiée sécurité cloud', actionPlan: 'Maintenir certifications à jour' },
      { title: 'Conformité réglementaire', description: 'Expertise compliance secteurs', actionPlan: 'Étendre à nouvelles réglementations' }
    ],
    weaknesses: [
      { title: 'Threat intelligence', description: 'Veille menaces à renforcer', actionPlan: 'Investir dans threat intelligence' },
      { title: 'Security automation', description: 'Automatisation sécurité limitée', actionPlan: 'Développer Security as Code' }
    ],
    opportunities: [
      { title: 'Zero Trust adoption', description: 'Modèle Zero Trust en croissance', actionPlan: 'Créer offres Zero Trust' },
      { title: 'Cyber insurance', description: 'Besoins assurance cyber', actionPlan: 'Partenariats assureurs' }
    ],
    threats: [
      { title: 'Évolution menaces', description: 'Menaces cyber en évolution', actionPlan: 'Veille continue et adaptation' },
      { title: 'Réglementation complexe', description: 'Multiplication réglementations', actionPlan: 'Expertise juridique renforcée' }
    ]
  }
};

// Génération des Business Plans
function generateCoherentBusinessPlans(): BusinessPlan[] {
  const businessPlans: BusinessPlan[] = [];
  const now = new Date();

  BUSINESS_PLAN_TEMPLATES.forEach((template, index) => {
    const createdDate = new Date(now.getTime() - randomInt(0, 90 * 24 * 60 * 60 * 1000));

    const businessPlan: BusinessPlan = {
      id: generateId(),
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      title: template.title,
      date: template.date
    };

    businessPlans.push(businessPlan);
  });

  return businessPlans;
}

// Génération des éléments SWOT cohérents
function generateCoherentSwotItems(businessPlans: BusinessPlan[]): SwotItem[] {
  const swotItems: SwotItem[] = [];

  businessPlans.forEach(businessPlan => {
    const template = BUSINESS_PLAN_TEMPLATES.find(t => t.title === businessPlan.title);
    if (!template) return;

    const swotTemplates = SWOT_TEMPLATES[template.focus as keyof typeof SWOT_TEMPLATES];
    if (!swotTemplates) return;

    const categories: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats'];
    
    categories.forEach(category => {
      const templates = swotTemplates[category];
      
      templates.forEach((swotTemplate, index) => {
        const createdDate = new Date(businessPlan.createdAt);
        createdDate.setDate(createdDate.getDate() + randomInt(1, 5));
        
        const swotItem: SwotItem = {
          id: generateId(),
          createdAt: createdDate.toISOString(),
          updatedAt: createdDate.toISOString(),
          businessPlanId: businessPlan.id,
          category,
          title: swotTemplate.title,
          description: swotTemplate.description,
          actionPlan: swotTemplate.actionPlan,
          position: {
            x: randomInt(50, 450),
            y: randomInt(50, 300)
          }
        };
        
        swotItems.push(swotItem);
      });
    });
  });

  return swotItems;
}

// Génération des matrices cohérentes
function generateCoherentSolutionMatrices(businessPlans: BusinessPlan[]): SolutionMatrix[] {
  const matrices: SolutionMatrix[] = [];
  const now = new Date();

  businessPlans.forEach((businessPlan, index) => {
    const template = BUSINESS_PLAN_TEMPLATES.find(t => t.title === businessPlan.title);
    if (!template) return;

    // Définir les axes selon le focus du business plan
    let horizontals: string[] = [];
    let verticals: string[] = [];
    
    switch (template.focus) {
      case 'cloud-services':
        horizontals = ['Migration', 'Modernisation', 'Optimisation', 'Innovation', 'Gouvernance'];
        verticals = ['Finance', 'Santé', 'Industrie', 'Retail', 'Public'];
        break;
      case 'data-analytics':
        horizontals = ['Ingestion', 'Stockage', 'Traitement', 'Analyse', 'Visualisation'];
        verticals = ['Temps Réel', 'Batch', 'Streaming', 'ML/AI', 'Reporting'];
        break;
      case 'devops':
        horizontals = ['CI/CD', 'Infrastructure', 'Monitoring', 'Security', 'Collaboration'];
        verticals = ['Startup', 'PME', 'Enterprise', 'Global', 'Public'];
        break;
      case 'serverless':
        horizontals = ['Compute', 'Storage', 'Integration', 'Monitoring', 'Security'];
        verticals = ['Web Apps', 'APIs', 'Data Processing', 'IoT', 'ML'];
        break;
      case 'security':
        horizontals = ['Identity', 'Network', 'Data', 'Application', 'Compliance'];
        verticals = ['GDPR', 'SOX', 'HIPAA', 'PCI-DSS', 'ISO27001'];
        break;
      default:
        horizontals = ['Solution A', 'Solution B', 'Solution C', 'Solution D', 'Solution E'];
        verticals = ['Secteur 1', 'Secteur 2', 'Secteur 3', 'Secteur 4', 'Secteur 5'];
    }

    // Générer les cellules de la matrice
    const cells: MatrixCell[][] = [];
    for (let h = 0; h < horizontals.length; h++) {
      const row: MatrixCell[] = [];
      for (let v = 0; v < verticals.length; v++) {
        const content: CellContent = {
          customText: `Solution ${horizontals[h]} pour ${verticals[v]} dans le contexte ${template.swotContext}`,
          customNote: Math.random() > 0.7 ? `Expertise spécialisée développée pour ${template.title}` : undefined,
          linkedReferences: [],
          linkedOfferings: [],
          lastUpdated: now.toISOString(),
          updatedBy: 'demo-generator'
        };

        row.push({
          verticalIndex: v,
          horizontalIndex: h,
          content
        });
      }
      cells.push(row);
    }

    // Générer la roadmap
    const roadmap = generateRoadmapForBusinessPlan(template);

    const matrix: SolutionMatrix = {
      id: generateId(),
      createdAt: businessPlan.createdAt,
      updatedAt: businessPlan.updatedAt,
      version: 1,
      name: `${template.matrixTheme} - ${template.title}`,
      description: `Matrice des solutions ${template.focus} dans le cadre du ${template.title}`,
      verticals,
      horizontals,
      cells,
      roadmap,
      status: 'published' as SolutionMatrixStatus,
      businessPlanId: businessPlan.id
    };

    matrices.push(matrix);
  });

  return matrices;
}

// Génération de roadmap spécifique au business plan
function generateRoadmapForBusinessPlan(template: typeof BUSINESS_PLAN_TEMPLATES[0]): RoadmapConfig {
  const now = new Date();
  const startDate = new Date(template.date);
  const endDate = new Date(startDate);
  endDate.setFullYear(endDate.getFullYear() + 2);

  const startQuarter = `Q${Math.ceil((startDate.getMonth() + 1) / 3)} ${startDate.getFullYear()}`;
  const endQuarter = `Q${Math.ceil((endDate.getMonth() + 1) / 3)} ${endDate.getFullYear()}`;

  // Workstreams spécifiques au focus
  const focusWorkstreams = {
    'cloud-services': [
      { name: 'MIGRATION', color: '#3B82F6' },
      { name: 'MODERNISATION', color: '#10B981' },
      { name: 'OPTIMISATION', color: '#F59E0B' },
      { name: 'GOUVERNANCE', color: '#8B5CF6' }
    ],
    'data-analytics': [
      { name: 'INGESTION', color: '#EF4444' },
      { name: 'PROCESSING', color: '#3B82F6' },
      { name: 'ANALYTICS', color: '#10B981' },
      { name: 'ML/AI', color: '#8B5CF6' }
    ],
    'devops': [
      { name: 'CI/CD', color: '#3B82F6' },
      { name: 'INFRASTRUCTURE', color: '#10B981' },
      { name: 'MONITORING', color: '#F59E0B' },
      { name: 'SECURITY', color: '#EF4444' }
    ],
    'serverless': [
      { name: 'ARCHITECTURE', color: '#8B5CF6' },
      { name: 'DEVELOPMENT', color: '#3B82F6' },
      { name: 'DEPLOYMENT', color: '#10B981' },
      { name: 'MONITORING', color: '#F59E0B' }
    ],
    'security': [
      { name: 'IDENTITY', color: '#EF4444' },
      { name: 'NETWORK', color: '#3B82F6' },
      { name: 'DATA', color: '#10B981' },
      { name: 'COMPLIANCE', color: '#8B5CF6' }
    ]
  };

  const workstreamTemplates = focusWorkstreams[template.focus as keyof typeof focusWorkstreams] || DEFAULT_WORKSTREAMS;

  const workstreams: RoadmapWorkstream[] = workstreamTemplates.map((ws, index) => ({
    id: generateId(),
    name: ws.name,
    color: ws.color,
    activities: generateActivitiesForFocus(ws.name, template.focus, startQuarter, endQuarter),
    milestones: generateMilestonesForFocus(ws.name, template.focus, startQuarter, endQuarter),
    order: index
  }));

  return {
    startQuarter,
    endQuarter,
    workstreams,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    createdBy: 'demo-generator',
    updatedBy: 'demo-generator'
  };
}

function generateActivitiesForFocus(workstreamName: string, focus: string, startQuarter: string, endQuarter: string): RoadmapActivity[] {
  const activities: RoadmapActivity[] = [];
  const now = new Date();

  // Activités spécifiques par focus et workstream
  const activityTemplates: Record<string, Record<string, string[]>> = {
    'cloud-services': {
      'MIGRATION': ['Assessment infrastructure existante', 'Migration applications critiques', 'Optimisation post-migration'],
      'MODERNISATION': ['Refactoring applications legacy', 'Adoption microservices', 'Containerisation'],
      'OPTIMISATION': ['Optimisation coûts', 'Performance tuning', 'Right-sizing resources'],
      'GOUVERNANCE': ['Mise en place FinOps', 'Politiques sécurité', 'Compliance framework']
    },
    'data-analytics': {
      'INGESTION': ['Setup data pipelines', 'Real-time streaming', 'Data quality framework'],
      'PROCESSING': ['ETL modernisation', 'Spark optimization', 'Serverless processing'],
      'ANALYTICS': ['Dashboard development', 'Self-service analytics', 'Advanced analytics'],
      'ML/AI': ['ML platform setup', 'Model development', 'MLOps implementation']
    }
  };

  const templates = activityTemplates[focus]?.[workstreamName] || [`Activité ${workstreamName} 1`, `Activité ${workstreamName} 2`];
  
  templates.forEach((template, index) => {
    const startDate = generateRandomDateInQuarterRange(startQuarter, endQuarter, index / templates.length);
    const endDate = generateRandomDateInQuarterRange(startQuarter, endQuarter, (index + 0.5) / templates.length);

    activities.push({
      id: generateId(),
      name: template,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      createdAt: now.toISOString(),
      createdBy: 'demo-generator'
    });
  });

  return activities;
}

function generateMilestonesForFocus(workstreamName: string, focus: string, startQuarter: string, endQuarter: string): RoadmapMilestone[] {
  const milestones: RoadmapMilestone[] = [];
  const now = new Date();

  const milestoneTemplates: Record<string, Record<string, Array<{ name: string, metric?: string }>>> = {
    'cloud-services': {
      'MIGRATION': [
        { name: 'Migration Phase 1 Complete', metric: '50% workloads migrated' },
        { name: 'Production Cutover', metric: '100% applications live' }
      ]
    },
    'data-analytics': {
      'ANALYTICS': [
        { name: 'Analytics Platform Live', metric: '10 dashboards deployed' },
        { name: 'Self-Service Enabled', metric: '100% business users trained' }
      ]
    }
  };

  const templates = milestoneTemplates[focus]?.[workstreamName] || [{ name: `Milestone ${workstreamName}` }];
  
  templates.forEach((template, index) => {
    const date = generateRandomDateInQuarterRange(startQuarter, endQuarter, (index + 1) / (templates.length + 1));

    milestones.push({
      id: generateId(),
      name: template.name,
      date: date.toISOString().split('T')[0],
      metric: template.metric,
      createdAt: now.toISOString(),
      createdBy: 'demo-generator'
    });
  });

  return milestones;
}

function generateRandomDateInQuarterRange(startQuarter: string, endQuarter: string, position: number): Date {
  const startDate = quarterToDate(startQuarter);
  const endDate = quarterToDate(endQuarter, true);

  const timeDiff = endDate.getTime() - startDate.getTime();
  const randomTime = startDate.getTime() + (timeDiff * position);

  return new Date(randomTime);
}

function quarterToDate(quarter: string, endOfQuarter: boolean = false): Date {
  const [q, year] = quarter.split(' ');
  const quarterNum = parseInt(q.replace('Q', ''));
  const yearNum = parseInt(year);

  const month = (quarterNum - 1) * 3;

  if (endOfQuarter) {
    return new Date(yearNum, month + 3, 0);
  } else {
    return new Date(yearNum, month, 1);
  }
}

// Génération des narratives cohérents
function generateCoherentNarratives(businessPlans: BusinessPlan[], swotItems: SwotItem[]): any[] {
  const narratives: any[] = [];
  const now = new Date();

  // Organiser les éléments SWOT par Business Plan
  const swotByBusinessPlan = swotItems.reduce((acc, item) => {
    if (!acc[item.businessPlanId]) {
      acc[item.businessPlanId] = [];
    }
    acc[item.businessPlanId].push(item);
    return acc;
  }, {} as Record<string, SwotItem[]>);

  businessPlans.forEach(businessPlan => {
    const template = BUSINESS_PLAN_TEMPLATES.find(t => t.title === businessPlan.title);
    if (!template) return;

    const businessPlanSwot = swotByBusinessPlan[businessPlan.id] || [];
    const createdDate = new Date(businessPlan.createdAt);
    createdDate.setDate(createdDate.getDate() + randomInt(5, 10));

    // Organiser les éléments SWOT par catégorie
    const swotByCategory = {
      strengths: businessPlanSwot.filter(item => item.category === 'strengths'),
      weaknesses: businessPlanSwot.filter(item => item.category === 'weaknesses'),
      opportunities: businessPlanSwot.filter(item => item.category === 'opportunities'),
      threats: businessPlanSwot.filter(item => item.category === 'threats')
    };

    const narrativeContent = generateCoherentNarrativeContent(businessPlan, template, swotByCategory);

    const narrative = {
      id: generateId(),
      version: 1,
      businessPlanId: businessPlan.id,
      content: narrativeContent,
      prompt: `Générer un narrative stratégique cohérent pour ${template.title} avec focus ${template.focus} et analyse SWOT intégrée`,
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      createdBy: 'demo-generator',
      isGenerated: true
    };

    narratives.push(narrative);
  });

  return narratives;
}

function generateCoherentNarrativeContent(businessPlan: BusinessPlan, template: typeof BUSINESS_PLAN_TEMPLATES[0], swotByCategory: Record<string, SwotItem[]>): string {
  const { strengths, weaknesses, opportunities, threats } = swotByCategory;

  return `# Narrative Stratégique - ${businessPlan.title}

## Contexte et Vision

Ce document présente la stratégie détaillée pour ${businessPlan.title}, une initiative majeure axée sur ${template.swotContext}. Cette stratégie s'appuie sur une analyse SWOT approfondie et vise à positionner notre organisation comme leader dans le domaine ${template.focus}.

## Analyse Stratégique des Forces

Notre positionnement dans ${template.focus} repose sur des atouts solides :

${strengths.map(item => `### ${item.title}

${item.description}

**Plan d'action :** ${item.actionPlan}

Cette force nous permet de nous différencier sur le marché ${template.focus} et de créer une valeur unique pour nos clients.`).join('\n\n')}

## Défis à Surmonter

Pour réussir dans ${template.swotContext}, nous devons adresser les défis suivants :

${weaknesses.map(item => `### ${item.title}

${item.description}

**Stratégie de mitigation :** ${item.actionPlan}

Cette faiblesse représente un risque pour notre stratégie ${template.focus} et nécessite une attention prioritaire.`).join('\n\n')}

## Opportunités de Marché

Le contexte actuel offre des opportunités exceptionnelles pour ${template.swotContext} :

${opportunities.map(item => `### ${item.title}

${item.description}

**Stratégie d'exploitation :** ${item.actionPlan}

Cette opportunité s'aligne parfaitement avec notre vision ${template.focus} et notre capacité d'exécution.`).join('\n\n')}

## Gestion des Risques Stratégiques

Nous avons identifié les menaces suivantes pour ${template.title} :

${threats.map(item => `### ${item.title}

${item.description}

**Plan de contingence :** ${item.actionPlan}

Cette menace pourrait impacter notre stratégie ${template.focus} et nécessite une surveillance continue.`).join('\n\n')}

## Synthèse et Recommandations Stratégiques

### Positionnement Concurrentiel

Notre analyse révèle une position favorable pour ${template.swotContext} avec ${strengths.length} forces majeures qui nous différencient sur le marché ${template.focus}. Les ${opportunities.length} opportunités identifiées correspondent parfaitement à nos capacités.

### Priorités d'Action

1. **Capitalisation sur les forces** : Exploiter notre expertise ${template.focus} pour accélérer la croissance
2. **Mitigation des faiblesses** : Investir prioritairement dans les ${weaknesses.length} domaines d'amélioration identifiés
3. **Saisie des opportunités** : Développer rapidement les capacités nécessaires pour le marché ${template.focus}
4. **Protection contre les menaces** : Mettre en place des mécanismes de veille et d'adaptation

### Indicateurs de Succès

- Renforcement de notre position sur le marché ${template.focus}
- Amélioration de nos capacités dans ${template.swotContext}
- Croissance de notre part de marché dans les segments ciblés
- Développement de nouvelles compétences différenciantes

## Conclusion

${template.title} représente une opportunité stratégique majeure pour notre organisation. En s'appuyant sur nos forces dans ${template.focus} et en adressant proactivement nos défis, nous pouvons créer un avantage concurrentiel durable.

La cohérence entre notre analyse SWOT, notre matrice de solutions ${template.matrixTheme}, et notre roadmap d'exécution garantit une approche intégrée et efficace pour ${template.swotContext}.

---
*Document généré le ${new Date().toLocaleDateString('fr-FR')} dans le cadre de la stratégie ${template.focus}*`;
}

// Fonction pour insérer les données par batch
async function batchInsert(tableName: string, items: Record<string, any>[], batchSize: number = 25): Promise<void> {
  console.log(`📝 Insertion de ${items.length} éléments dans ${tableName}...`);

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const putRequests = batch.map(item => ({
      PutRequest: { Item: item as Record<string, any> }
    }));

    try {
      await dynamoDbClient.send(new BatchWriteCommand({
        RequestItems: {
          [tableName]: putRequests
        }
      }));

      console.log(`   ✅ Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(items.length / batchSize)} inséré`);

      if (i + batchSize < items.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } catch (error: any) {
      if (error.name === 'ResourceNotFoundException') {
        console.log(`   ⚠️  Table ${tableName} n'existe pas - insertion ignorée`);
        return;
      }
      console.error(`   ❌ Erreur lors de l'insertion du batch ${Math.floor(i / batchSize) + 1}:`, error);
      throw error;
    }
  }
}

// Fonction principale
async function main(): Promise<void> {
  console.log('🚀 Génération de données de démonstration cohérentes...\n');

  const isDryRun = process.argv.includes('--dry-run');
  if (isDryRun) {
    console.log('🔍 Mode test activé - Aucune insertion en base\n');
  }

  try {
    console.log('📋 Génération des données cohérentes...');
    
    // Générer les Business Plans
    const businessPlans = generateCoherentBusinessPlans();
    console.log(`   ✅ ${businessPlans.length} Business Plans cohérents générés`);

    // Générer les éléments SWOT associés
    const swotItems = generateCoherentSwotItems(businessPlans);
    console.log(`   ✅ ${swotItems.length} éléments SWOT cohérents générés`);

    // Générer les matrices de solution associées
    const solutionMatrices = generateCoherentSolutionMatrices(businessPlans);
    console.log(`   ✅ ${solutionMatrices.length} matrices de solution cohérentes générées`);

    // Générer les narratives cohérents
    const narratives = generateCoherentNarratives(businessPlans, swotItems);
    console.log(`   ✅ ${narratives.length} narratives cohérents générés\n`);

    // Insertion dans DynamoDB
    if (!isDryRun) {
      console.log('💾 Insertion des données cohérentes...');

      await batchInsert(TABLES.BUSINESS_PLANS, businessPlans);
      await batchInsert(TABLES.SWOT_ITEMS, swotItems);
      await batchInsert(TABLES.SOLUTION_MATRIX, solutionMatrices);
      await batchInsert(TABLES.NARRATIVES, narratives);
    } else {
      console.log('🔍 Mode test - Insertion en base ignorée');
    }

    console.log('\n🎉 Génération de données cohérentes terminée avec succès !');
    console.log('\n📈 Résumé des données cohérentes:');
    console.log(`   • ${businessPlans.length} Business Plans`);
    console.log(`   • ${swotItems.length} éléments SWOT (${(swotItems.length / businessPlans.length).toFixed(1)} par BP)`);
    console.log(`   • ${solutionMatrices.length} matrices de solution (1 par BP)`);
    console.log(`   • ${narratives.length} narratives (1 par BP)`);

    console.log('\n🔗 Cohérence des relations:');
    console.log(`   • Chaque Business Plan a sa matrice de solution dédiée`);
    console.log(`   • Chaque Business Plan a des éléments SWOT contextualisés`);
    console.log(`   • Chaque Business Plan a un narrative intégré`);
    console.log(`   • Toutes les roadmaps sont adaptées au focus du Business Plan`);

    // Statistiques par focus
    const focusStats = businessPlans.reduce((acc, bp) => {
      const template = BUSINESS_PLAN_TEMPLATES.find(t => t.title === bp.title);
      if (template) {
        acc[template.focus] = (acc[template.focus] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    console.log('\n📊 Répartition par domaine:');
    Object.entries(focusStats).forEach(([focus, count]) => {
      console.log(`   • ${focus}: ${count} Business Plan(s)`);
    });

    console.log('\n✅ Toutes les données sont garanties cohérentes et liées !');

  } catch (error) {
    console.error('❌ Erreur lors de la génération:', error);
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  main().catch(console.error);
}