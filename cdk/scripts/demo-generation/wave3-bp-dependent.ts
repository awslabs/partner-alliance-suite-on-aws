/**
 * TROISIÈME VAGUE : Génération des contenus dépendants des Business Plans
 * - SwotItems
 * - SolutionMatrix (avec roadmaps)
 * - Narratives
 */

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
  DEFAULT_WORKSTREAMS,
  CustomerReference,
  PackagedOffering
} from '../../src/shared/types/index';

import { generateId, randomChoice, randomChoices, randomInt } from './config';

// Templates SWOT par domaine
const SWOT_TEMPLATES_BY_DOMAIN = {
  cloud: {
    strengths: [
      { title: 'Expertise AWS certifiée', description: 'Équipe avec certifications AWS avancées', actionPlan: 'Maintenir et développer les certifications' },
      { title: 'Portfolio cloud mature', description: 'Solutions cloud éprouvées en production', actionPlan: 'Enrichir avec nouvelles technologies cloud' },
      { title: 'Partenariat AWS solide', description: 'Relation privilégiée avec AWS', actionPlan: 'Renforcer le partenariat stratégique' }
    ],
    weaknesses: [
      { title: 'Capacité delivery limitée', description: 'Équipe technique encore restreinte', actionPlan: 'Recruter et former de nouveaux consultants cloud' },
      { title: 'Couverture multi-cloud', description: 'Focus principalement sur AWS', actionPlan: 'Développer expertise Azure et GCP' },
      { title: 'Outils internes', description: 'Processus encore manuels', actionPlan: 'Automatiser les processus récurrents' }
    ],
    opportunities: [
      { title: 'Croissance marché cloud', description: 'Adoption accélérée post-COVID', actionPlan: 'Capitaliser avec offres adaptées' },
      { title: 'Nouvelles régions AWS', description: 'Expansion géographique AWS', actionPlan: 'Développer présence locale' },
      { title: 'Technologies émergentes', description: 'IA, IoT, Edge Computing', actionPlan: 'Investir dans la R&D' }
    ],
    threats: [
      { title: 'Concurrence accrue', description: 'Nouveaux acteurs sur le marché', actionPlan: 'Différencier par expertise technique' },
      { title: 'Évolution rapide services', description: 'Nouveaux services AWS fréquents', actionPlan: 'Veille technologique continue' },
      { title: 'Guerre des talents', description: 'Difficulté recrutement profils cloud', actionPlan: 'Programme de formation interne' }
    ]
  },
  data: {
    strengths: [
      { title: 'Expertise Big Data', description: 'Maîtrise des architectures data modernes', actionPlan: 'Développer expertise IA générative' },
      { title: 'Partenariats data', description: 'Relations avec éditeurs spécialisés', actionPlan: 'Renforcer écosystème partenaires' },
      { title: 'Projets complexes', description: 'Expérience sur projets data critiques', actionPlan: 'Capitaliser sur les success stories' }
    ],
    weaknesses: [
      { title: 'Compétences IA limitées', description: 'Peu d\'expertise en ML/AI', actionPlan: 'Former l\'équipe aux technologies IA' },
      { title: 'Outils propriétaires', description: 'Dépendance à certains éditeurs', actionPlan: 'Diversifier le portfolio d\'outils' },
      { title: 'Gouvernance data', description: 'Processus de gouvernance immatures', actionPlan: 'Mettre en place framework de gouvernance' }
    ],
    opportunities: [
      { title: 'IA générative', description: 'Explosion de la demande en IA', actionPlan: 'Développer offres IA spécialisées' },
      { title: 'Réglementation data', description: 'Besoin croissant de compliance', actionPlan: 'Créer offres conformité RGPD' },
      { title: 'Real-time analytics', description: 'Demande pour analytics temps réel', actionPlan: 'Investir dans les technologies streaming' }
    ],
    threats: [
      { title: 'Géants tech', description: 'Concurrence des GAFAM', actionPlan: 'Se positionner sur la niche expertise' },
      { title: 'Évolution réglementaire', description: 'Changements fréquents des lois', actionPlan: 'Veille réglementaire active' },
      { title: 'Complexité croissante', description: 'Projets de plus en plus complexes', actionPlan: 'Renforcer les compétences techniques' }
    ]
  },
  devops: {
    strengths: [
      { title: 'Automatisation avancée', description: 'Maîtrise des pipelines CI/CD', actionPlan: 'Étendre l\'automatisation à tous les projets' },
      { title: 'Culture DevOps', description: 'Équipe formée aux pratiques DevOps', actionPlan: 'Évangéliser les bonnes pratiques' },
      { title: 'Outils modernes', description: 'Stack technologique à jour', actionPlan: 'Maintenir la veille technologique' }
    ],
    weaknesses: [
      { title: 'Monitoring limité', description: 'Observabilité insuffisante', actionPlan: 'Implémenter solution monitoring complète' },
      { title: 'Sécurité DevSecOps', description: 'Intégration sécurité perfectible', actionPlan: 'Former l\'équipe aux pratiques DevSecOps' },
      { title: 'Documentation', description: 'Processus peu documentés', actionPlan: 'Créer base de connaissances complète' }
    ],
    opportunities: [
      { title: 'Transformation digitale', description: 'Accélération des transformations', actionPlan: 'Positionner offres transformation' },
      { title: 'Cloud-native', description: 'Migration vers architectures cloud-native', actionPlan: 'Développer expertise containers/K8s' },
      { title: 'GitOps', description: 'Adoption croissante GitOps', actionPlan: 'Créer offres GitOps spécialisées' }
    ],
    threats: [
      { title: 'Complexité croissante', description: 'Architectures de plus en plus complexes', actionPlan: 'Simplifier et standardiser les approches' },
      { title: 'Évolution rapide outils', description: 'Nouveaux outils fréquents', actionPlan: 'Évaluation continue des outils' },
      { title: 'Résistance changement', description: 'Difficultés adoption DevOps', actionPlan: 'Accompagnement change management' }
    ]
  },
  security: {
    strengths: [
      { title: 'Certifications sécurité', description: 'Équipe certifiée en cybersécurité', actionPlan: 'Maintenir les certifications à jour' },
      { title: 'Conformité réglementaire', description: 'Expertise RGPD, SOC2, ISO27001', actionPlan: 'Étendre à d\'autres référentiels' },
      { title: 'Outils de sécurité', description: 'Suite d\'outils sécurité complète', actionPlan: 'Optimiser l\'utilisation des outils' }
    ],
    weaknesses: [
      { title: 'Réponse incidents', description: 'Processus de réponse à améliorer', actionPlan: 'Créer un SOC opérationnel' },
      { title: 'Formation utilisateurs', description: 'Sensibilisation sécurité insuffisante', actionPlan: 'Programme de formation sécurité' },
      { title: 'Tests sécurité', description: 'Tests de pénétration irréguliers', actionPlan: 'Automatiser les tests sécurité' }
    ],
    opportunities: [
      { title: 'Zero Trust', description: 'Adoption croissante Zero Trust', actionPlan: 'Développer offres Zero Trust' },
      { title: 'Cyber assurance', description: 'Marché de l\'assurance cyber', actionPlan: 'Partenariats avec assureurs' },
      { title: 'IA sécurité', description: 'IA pour la détection de menaces', actionPlan: 'Intégrer IA dans les solutions sécurité' }
    ],
    threats: [
      { title: 'Menaces évolutives', description: 'Nouvelles menaces constantes', actionPlan: 'Veille sécurité permanente' },
      { title: 'Pénurie talents', description: 'Manque d\'experts cybersécurité', actionPlan: 'Programme de formation interne' },
      { title: 'Réglementation', description: 'Évolution constante des lois', actionPlan: 'Veille réglementaire active' }
    ]
  }
};

export function generateSwotItems(businessPlans: BusinessPlan[]): SwotItem[] {
  const swotItems: SwotItem[] = [];
  const now = new Date();

  businessPlans.forEach(bp => {
    // Déterminer le domaine du business plan
    const domain = getDomainFromBusinessPlan(bp);
    const templates = SWOT_TEMPLATES_BY_DOMAIN[domain] || SWOT_TEMPLATES_BY_DOMAIN.cloud;

    // Générer des éléments SWOT pour chaque catégorie
    const categories: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats'];
    
    categories.forEach(category => {
      const categoryTemplates = templates[category];
      const itemCount = randomInt(2, 4); // 2-4 items par catégorie
      const selectedTemplates = randomChoices(categoryTemplates, itemCount);

      selectedTemplates.forEach(template => {
        const swotItem: SwotItem = {
          id: generateId(),
          businessPlanId: bp.id,
          category,
          title: template.title,
          description: template.description,
          actionPlan: template.actionPlan,
          position: {
            x: randomInt(50, 800),
            y: randomInt(50, 600)
          },
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          createdBy: `user-${randomInt(1, 5)}`,
          updatedBy: `user-${randomInt(1, 5)}`
        };

        swotItems.push(swotItem);
      });
    });
  });

  return swotItems;
}

function getDomainFromBusinessPlan(bp: BusinessPlan): keyof typeof SWOT_TEMPLATES_BY_DOMAIN {
  const title = bp.title.toLowerCase();
  if (title.includes('data') || title.includes('analytics') || title.includes('ia')) return 'data';
  if (title.includes('devops')) return 'devops';
  if (title.includes('security') || title.includes('sécurité')) return 'security';
  return 'cloud'; // default
}

export function generateSolutionMatrices(customerReferences: CustomerReference[], packagedOfferings: PackagedOffering[], businessPlans: BusinessPlan[]): SolutionMatrix[] {
  const matrices: SolutionMatrix[] = [];
  const now = new Date();

  // Créer une matrice pour chaque business plan
  businessPlans.forEach((bp, index) => {
    const domain = getDomainFromBusinessPlan(bp);
    const matrixTemplate = getMatrixTemplateForDomain(domain, index);

    // Générer les cellules de la matrice
    const cells: MatrixCell[][] = [];
    for (let row = 0; row < matrixTemplate.horizontals.length; row++) {
      const cellRow: MatrixCell[] = [];
      for (let col = 0; col < matrixTemplate.verticals.length; col++) {
        const content: CellContent = {
          customText: Math.random() > 0.3 ? generateCellText(matrixTemplate.horizontals[row], matrixTemplate.verticals[col]) : undefined,
          linkedReferences: Math.random() > 0.7 ? randomChoices(customerReferences, randomInt(1, 3)).map(ref => ({
            id: ref.id,
            type: 'customer-reference' as const,
            displayName: ref.clientName,
            addedAt: now.toISOString(),
            addedBy: `user-${randomInt(1, 5)}`
          })) : [],
          linkedOfferings: Math.random() > 0.6 ? randomChoices(packagedOfferings, randomInt(1, 2)).map(offering => ({
            id: offering.id,
            type: 'packaged-offering' as const,
            displayName: offering.name,
            addedAt: now.toISOString(),
            addedBy: `user-${randomInt(1, 5)}`
          })) : [],
          lastUpdated: now.toISOString(),
          updatedBy: `user-${randomInt(1, 5)}`
        };

        cellRow.push({
          verticalIndex: col,
          horizontalIndex: row,
          content
        });
      }
      cells.push(cellRow);
    }

    // Générer la roadmap
    const roadmap = generateRoadmapForMatrix(matrixTemplate.roadmapStart, matrixTemplate.roadmapEnd);

    const matrix: SolutionMatrix = {
      id: generateId(),
      version: randomInt(1, 3),
      name: matrixTemplate.name,
      description: matrixTemplate.description,
      verticals: matrixTemplate.verticals,
      horizontals: matrixTemplate.horizontals,
      cells,
      status: randomChoice(['draft', 'review', 'approved', 'published'] as SolutionMatrixStatus[]),
      businessPlanId: bp.id,
      roadmap,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: `user-${randomInt(1, 5)}`,
      updatedBy: `user-${randomInt(1, 5)}`
    };

    matrices.push(matrix);
  });

  return matrices;
}

function getMatrixTemplateForDomain(domain: string, index: number): {
  name: string;
  description: string;
  horizontals: string[];
  verticals: string[];
  roadmapStart: string;
  roadmapEnd: string;
} {
  const templates: Record<string, {
    name: string;
    description: string;
    horizontals: string[];
    verticals: string[];
    roadmapStart: string;
    roadmapEnd: string;
  }> = {
    cloud: {
      name: `Solutions Cloud par Secteur - ${new Date().getFullYear()}`,
      description: 'Matrice des solutions cloud organisées par secteur client',
      horizontals: ['Migration & Modernisation', 'Optimisation Coûts', 'Sécurité & Compliance', 'DevOps & Automation', 'Monitoring & Observabilité'],
      verticals: ['Finance', 'Santé', 'Retail', 'Industrie', 'Secteur Public'],
      roadmapStart: 'Q1 2024',
      roadmapEnd: 'Q4 2025'
    },
    data: {
      name: `Plateforme Data & Analytics - ${new Date().getFullYear()}`,
      description: 'Solutions data et analytics par cas d\'usage',
      horizontals: ['Data Lake', 'Real-time Analytics', 'Machine Learning', 'Business Intelligence', 'Data Governance'],
      verticals: ['E-commerce', 'Finance', 'IoT', 'Marketing', 'Operations'],
      roadmapStart: 'Q2 2024',
      roadmapEnd: 'Q3 2025'
    },
    devops: {
      name: `Transformation DevOps Enterprise - ${new Date().getFullYear()}`,
      description: 'Solutions DevOps par niveau de maturité',
      horizontals: ['CI/CD Basique', 'Infrastructure as Code', 'Monitoring Avancé', 'DevSecOps', 'GitOps'],
      verticals: ['Startup', 'PME', 'Grande Entreprise', 'Secteur Public', 'Scale-up'],
      roadmapStart: 'Q3 2024',
      roadmapEnd: 'Q2 2025'
    },
    security: {
      name: `Framework Sécurité & Compliance - ${new Date().getFullYear()}`,
      description: 'Solutions sécurité par niveau de conformité',
      horizontals: ['Identity & Access', 'Network Security', 'Data Protection', 'Threat Detection', 'Compliance'],
      verticals: ['RGPD', 'SOC2', 'ISO27001', 'PCI-DSS', 'HIPAA'],
      roadmapStart: 'Q1 2024',
      roadmapEnd: 'Q4 2025'
    }
  };

  return templates[domain] || templates.cloud;
}

function generateCellText(horizontal: string, vertical: string): string {
  const templates = [
    `Solution ${horizontal} adaptée au secteur ${vertical}`,
    `Approche spécialisée ${horizontal} pour ${vertical}`,
    `Framework ${horizontal} optimisé ${vertical}`,
    `Méthodologie ${horizontal} contextualisée ${vertical}`,
    `Offre ${horizontal} sur mesure pour ${vertical}`
  ];
  return randomChoice(templates);
}

function generateRoadmapForMatrix(startQuarter: string, endQuarter: string): RoadmapConfig {
  const now = new Date();

  const workstreams: RoadmapWorkstream[] = DEFAULT_WORKSTREAMS.map((template, index) => {
    const workstream: RoadmapWorkstream = {
      id: generateId(),
      name: template.name,
      color: template.color,
      activities: generateActivitiesForWorkstream(template.name, startQuarter, endQuarter),
      milestones: generateMilestonesForWorkstream(template.name, startQuarter, endQuarter),
      order: index
    };

    return workstream;
  });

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

function generateActivitiesForWorkstream(workstreamName: string, startQuarter: string, endQuarter: string): RoadmapActivity[] {
  const activities: RoadmapActivity[] = [];
  const now = new Date();

  const activityTemplates: Record<string, string[]> = {
    'BUILD': [
      'Développement MVP Solution Analytics',
      'Implémentation Architecture Serverless',
      'Création Framework DevOps',
      'Développement Plateforme IoT',
      'Mise en place CI/CD Pipeline'
    ],
    'SALE': [
      'Création Sales Kit Migration',
      'Formation équipe commerciale',
      'Développement Case Studies',
      'Préparation démonstrations clients',
      'Mise à jour documentation commerciale'
    ],
    'SCALE': [
      'Recrutement équipe technique',
      'Formation certifications AWS',
      'Expansion équipe delivery',
      'Mise en place processus qualité',
      'Développement partenariats'
    ],
    'APN': [
      'Préparation Migration Competency',
      'Soumission Data Analytics Competency',
      'Renouvellement DevOps Competency',
      'Préparation MSP Designation',
      'Audit Security Competency'
    ]
  };

  const templates = activityTemplates[workstreamName] || ['Activité générique'];
  const activityCount = randomInt(3, 5);
  const selectedTemplates = randomChoices(templates, activityCount);

  selectedTemplates.forEach((template, index) => {
    // Mieux répartir les activités dans le temps
    const startPosition = (index * 0.8) / selectedTemplates.length; // Commence plus tôt
    const duration = 0.2 + (Math.random() * 0.3); // Durée variable entre 0.2 et 0.5 de la période totale
    const endPosition = Math.min(startPosition + duration, 1.0);
    
    const startDate = generateRandomDateInQuarterRange(startQuarter, endQuarter, startPosition);
    const endDate = generateRandomDateInQuarterRange(startQuarter, endQuarter, endPosition);

    activities.push({
      id: generateId(),
      name: template,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      startQuarter: dateToQuarter(startDate),
      endQuarter: dateToQuarter(endDate),
      status: randomChoice(['planned', 'in-progress', 'completed', 'blocked']),
      createdAt: now.toISOString(),
      createdBy: 'demo-generator'
    });
  });

  return activities;
}

function generateMilestonesForWorkstream(workstreamName: string, startQuarter: string, endQuarter: string): RoadmapMilestone[] {
  const milestones: RoadmapMilestone[] = [];
  const now = new Date();

  const milestoneTemplates: Record<string, Array<{ name: string, metric?: string }>> = {
    'BUILD': [
      { name: 'MVP Analytics Livré', metric: '100% fonctionnalités core' },
      { name: 'Architecture Serverless Validée', metric: 'Performance < 200ms' },
      { name: 'Framework DevOps Opérationnel', metric: 'Déploiement < 10min' }
    ],
    'SALE': [
      { name: 'Sales Kit Finalisé', metric: '5 supports commerciaux' },
      { name: 'Équipe Formée', metric: '100% équipe certifiée' },
      { name: 'Pipeline Commercial Actif', metric: '10 prospects qualifiés' }
    ],
    'SCALE': [
      { name: 'Équipe Renforcée', metric: '+5 consultants' },
      { name: 'Certifications Obtenues', metric: '80% équipe certifiée AWS' },
      { name: 'Processus Qualité Actifs', metric: 'ISO 27001 compliance' }
    ],
    'APN': [
      { name: 'Migration Competency Obtenue', metric: 'Désignation validée AWS' },
      { name: 'Data Analytics Soumise', metric: 'Dossier complet soumis' },
      { name: 'MSP Status Actif', metric: 'Certification MSP renouvelée' }
    ]
  };

  const templates = milestoneTemplates[workstreamName] || [{ name: 'Jalon générique' }];
  const milestoneCount = randomInt(2, 3);
  const selectedTemplates = randomChoices(templates, milestoneCount);

  selectedTemplates.forEach((template, index) => {
    // Répartir les jalons de manière plus équilibrée
    const position = (index + 0.5) / selectedTemplates.length;
    const date = generateRandomDateInQuarterRange(startQuarter, endQuarter, position);

    milestones.push({
      id: generateId(),
      name: template.name,
      date: date.toISOString().split('T')[0],
      quarter: dateToQuarter(date),
      metric: template.metric,
      status: randomChoice(['planned', 'in-progress', 'completed', 'blocked']),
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

function dateToQuarter(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-11
  const quarter = Math.floor(month / 3) + 1;
  return `Q${quarter} ${year}`;
}

export function generateNarratives(businessPlans: BusinessPlan[], swotItems: SwotItem[]): any[] {
  const narratives: any[] = [];
  const now = new Date();

  businessPlans.forEach(bp => {
    const bpSwotItems = swotItems.filter(item => item.businessPlanId === bp.id);
    
    // Grouper les SWOT par catégorie
    const swotByCategory = bpSwotItems.reduce((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {} as Record<string, SwotItem[]>);

    // Générer le narrative
    const content = generateNarrativeContent(bp, swotByCategory);

    const narrative = {
      id: generateId(),
      businessPlanId: bp.id,
      title: `Narrative Stratégique - ${bp.title}`,
      content,
      status: randomChoice(['draft', 'review', 'approved', 'published']),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      createdBy: `user-${randomInt(1, 5)}`,
      updatedBy: `user-${randomInt(1, 5)}`,
      version: randomInt(1, 3),
      tags: ['narrative', 'strategy', getDomainFromBusinessPlan(bp)]
    };

    narratives.push(narrative);
  });

  return narratives;
}

function generateNarrativeContent(bp: BusinessPlan, swotByCategory: Record<string, SwotItem[]>): string {
  const domain = getDomainFromBusinessPlan(bp);
  
  let content = `# ${bp.title}\n\n`;
  content += `## Vision Stratégique\n\n`;
  content += `Ce business plan définit notre stratégie pour ${bp.title.toLowerCase()} dans le contexte de transformation digitale actuelle.\n\n`;
  
  content += `## Contexte et Enjeux\n\n`;
  content += `Dans le contexte actuel de transformation digitale accélérée, notre initiative "${bp.title}" s'inscrit dans une démarche stratégique visant à renforcer notre positionnement sur le marché ${domain}.\n\n`;
  
  content += `## Objectifs Stratégiques\n\n`;
  content += `Cette initiative vise à développer nos capacités dans le domaine ${domain} et à créer de la valeur pour nos clients.\n\n`;

  // Intégrer l'analyse SWOT
  content += `## Analyse Stratégique (SWOT)\n\n`;
  
  if (swotByCategory.strengths?.length > 0) {
    content += `### Forces\n`;
    content += `Nos principales forces pour ce projet incluent :\n`;
    swotByCategory.strengths.forEach(item => {
      content += `- **${item.title}** : ${item.description}\n`;
    });
    content += `\n`;
  }

  if (swotByCategory.opportunities?.length > 0) {
    content += `### Opportunités\n`;
    content += `Les opportunités de marché identifiées :\n`;
    swotByCategory.opportunities.forEach(item => {
      content += `- **${item.title}** : ${item.description}\n`;
    });
    content += `\n`;
  }

  if (swotByCategory.weaknesses?.length > 0) {
    content += `### Défis à Relever\n`;
    content += `Les points d'amélioration identifiés :\n`;
    swotByCategory.weaknesses.forEach(item => {
      content += `- **${item.title}** : ${item.description} → *Action : ${item.actionPlan}*\n`;
    });
    content += `\n`;
  }

  if (swotByCategory.threats?.length > 0) {
    content += `### Risques et Mitigation\n`;
    content += `Les menaces identifiées et nos stratégies de mitigation :\n`;
    swotByCategory.threats.forEach(item => {
      content += `- **${item.title}** : ${item.description} → *Mitigation : ${item.actionPlan}*\n`;
    });
    content += `\n`;
  }

  content += `## Métriques de Succès\n\n`;
  content += `Les métriques de succès seront définies en fonction des objectifs spécifiques de chaque initiative.\n\n`;

  content += `## Timeline\n\n`;
  content += `**Date de création** : ${new Date(bp.date).toLocaleDateString('fr-FR')}\n\n`;

  content += `## Conclusion\n\n`;
  content += `Cette initiative représente un investissement stratégique majeur pour notre croissance. En capitalisant sur nos forces et en adressant proactivement nos défis, nous sommes confiants dans notre capacité à atteindre les objectifs fixés et à renforcer notre position de leader sur le marché ${domain}.`;

  return content;
}