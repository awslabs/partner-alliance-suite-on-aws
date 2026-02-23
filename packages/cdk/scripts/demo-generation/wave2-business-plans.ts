/**
 * DEUXIÈME VAGUE : Génération des Business Plans
 */

import { BusinessPlan } from '../../src/shared/types/index';
import { generateId, randomChoice, randomInt } from './config';

// Templates de Business Plans
const BUSINESS_PLAN_TEMPLATES = [
  {
    title: 'Expansion Services Cloud Q1 2024',
    description: 'Plan stratégique pour l\'expansion de nos services cloud avec focus sur la migration et l\'optimisation',
    objectives: [
      'Augmenter le chiffre d\'affaires cloud de 40%',
      'Développer 3 nouvelles offres de migration',
      'Certifier 5 consultants supplémentaires AWS',
      'Établir des partenariats avec 2 ISV majeurs'
    ],
    keyMetrics: [
      { name: 'Revenus Cloud', target: '2.5M€', current: '1.8M€' },
      { name: 'Projets Migration', target: '25', current: '18' },
      { name: 'Certifications AWS', target: '15', current: '10' },
      { name: 'Satisfaction Client', target: '95%', current: '88%' }
    ],
    timeline: 'Q1 2024 - Q4 2024',
    budget: 450000,
    risks: [
      'Concurrence accrue sur le marché cloud',
      'Difficulté de recrutement de profils qualifiés',
      'Évolution rapide des services AWS'
    ]
  },
  {
    title: 'Initiative Data Analytics & IA 2024',
    description: 'Développement de nos capacités en analytics et intelligence artificielle pour répondre à la demande croissante',
    objectives: [
      'Lancer 2 offres packagées Data Analytics',
      'Développer une expertise en IA générative',
      'Former l\'équipe aux services AWS AI/ML',
      'Réaliser 10 projets pilotes IA'
    ],
    keyMetrics: [
      { name: 'Projets Analytics', target: '15', current: '6' },
      { name: 'Revenus IA', target: '800K€', current: '200K€' },
      { name: 'Certifications ML', target: '8', current: '2' },
      { name: 'ROI Projets IA', target: '300%', current: '150%' }
    ],
    timeline: 'Q2 2024 - Q1 2025',
    budget: 320000,
    risks: [
      'Complexité technique des projets IA',
      'Besoin de formation approfondie équipe',
      'Investissement R&D important'
    ]
  },
  {
    title: 'Transformation DevOps Enterprise',
    description: 'Accélération de notre offre DevOps pour les grandes entreprises avec focus sur l\'automatisation',
    objectives: [
      'Développer une offre DevOps Enterprise',
      'Automatiser nos processus internes',
      'Obtenir la certification DevOps Competency',
      'Créer un centre d\'excellence DevOps'
    ],
    keyMetrics: [
      { name: 'Projets DevOps', target: '20', current: '12' },
      { name: 'Temps Déploiement', target: '< 10min', current: '45min' },
      { name: 'Taux Automatisation', target: '90%', current: '60%' },
      { name: 'Satisfaction DevOps', target: '92%', current: '78%' }
    ],
    timeline: 'Q1 2024 - Q3 2024',
    budget: 280000,
    risks: [
      'Résistance au changement interne',
      'Complexité des environnements clients',
      'Évolution rapide des outils DevOps'
    ]
  },
  {
    title: 'Programme Serverless & Containers',
    description: 'Positionnement sur les technologies serverless et containers pour moderniser les applications clients',
    objectives: [
      'Créer 2 offres Serverless packagées',
      'Développer expertise Kubernetes/EKS',
      'Migrer nos outils internes en serverless',
      'Former l\'équipe aux architectures cloud-native'
    ],
    keyMetrics: [
      { name: 'Projets Serverless', target: '12', current: '4' },
      { name: 'Coût Infrastructure', target: '-40%', current: '-15%' },
      { name: 'Performance Apps', target: '+60%', current: '+25%' },
      { name: 'Expertise Containers', target: '10 experts', current: '4 experts' }
    ],
    timeline: 'Q2 2024 - Q4 2024',
    budget: 200000,
    risks: [
      'Courbe d\'apprentissage importante',
      'Dépendance aux services AWS',
      'Sécurité des architectures serverless'
    ]
  },
  {
    title: 'Renforcement Sécurité & Compliance',
    description: 'Développement de notre expertise sécurité pour répondre aux exigences réglementaires croissantes',
    objectives: [
      'Obtenir la Security Competency AWS',
      'Développer offres RGPD/SOC2/ISO27001',
      'Créer un SOC (Security Operations Center)',
      'Former l\'équipe à la sécurité cloud'
    ],
    keyMetrics: [
      { name: 'Audits Sécurité', target: '30', current: '12' },
      { name: 'Certifications Sécu', target: '12', current: '5' },
      { name: 'Incidents Sécurité', target: '0', current: '2' },
      { name: 'Conformité Clients', target: '100%', current: '85%' }
    ],
    timeline: 'Q1 2024 - Q2 2025',
    budget: 380000,
    risks: [
      'Évolution constante des menaces',
      'Complexité réglementaire',
      'Coût des outils de sécurité'
    ]
  },
  {
    title: 'Expansion Géographique Europe',
    description: 'Extension de nos activités vers les marchés européens avec focus sur l\'Allemagne et l\'Espagne',
    objectives: [
      'Ouvrir un bureau à Berlin',
      'Recruter une équipe locale de 8 personnes',
      'Adapter nos offres aux réglementations locales',
      'Établir des partenariats locaux'
    ],
    keyMetrics: [
      { name: 'Revenus Europe', target: '1.2M€', current: '0€' },
      { name: 'Équipe Locale', target: '8 personnes', current: '0' },
      { name: 'Clients Européens', target: '15', current: '2' },
      { name: 'Partenariats', target: '5', current: '0' }
    ],
    timeline: 'Q3 2024 - Q2 2025',
    budget: 600000,
    risks: [
      'Barrières culturelles et linguistiques',
      'Réglementations locales complexes',
      'Concurrence locale établie'
    ]
  },
  {
    title: 'Innovation Lab & R&D 2024',
    description: 'Création d\'un laboratoire d\'innovation pour explorer les technologies émergentes et développer des POCs',
    objectives: [
      'Créer un Innovation Lab interne',
      'Développer 5 POCs technologies émergentes',
      'Établir des partenariats avec des startups',
      'Publier des whitepapers techniques'
    ],
    keyMetrics: [
      { name: 'POCs Développés', target: '5', current: '0' },
      { name: 'Brevets Déposés', target: '2', current: '0' },
      { name: 'Publications', target: '8', current: '1' },
      { name: 'ROI Innovation', target: '200%', current: '0%' }
    ],
    timeline: 'Q1 2024 - Q4 2024',
    budget: 150000,
    risks: [
      'Retour sur investissement incertain',
      'Dispersion des efforts',
      'Difficulté à commercialiser les innovations'
    ]
  },
  {
    title: 'Programme Partenariats Stratégiques',
    description: 'Développement d\'un écosystème de partenaires pour étendre notre reach et nos capacités',
    objectives: [
      'Signer 3 partenariats technologiques majeurs',
      'Développer un programme de channel partners',
      'Créer des offres co-développées',
      'Établir un marketplace de solutions'
    ],
    keyMetrics: [
      { name: 'Partenaires Actifs', target: '10', current: '3' },
      { name: 'Revenus Partenaires', target: '30%', current: '10%' },
      { name: 'Projets Conjoints', target: '15', current: '2' },
      { name: 'Satisfaction Partenaires', target: '90%', current: '75%' }
    ],
    timeline: 'Q2 2024 - Q1 2025',
    budget: 100000,
    risks: [
      'Alignement des intérêts difficile',
      'Gestion de la complexité partenariale',
      'Cannibalisation des revenus directs'
    ]
  }
];

export function generateBusinessPlans(count: number): BusinessPlan[] {
  const businessPlans: BusinessPlan[] = [];
  const now = new Date();

  // Sélectionner des templates aléatoires
  const selectedTemplates = BUSINESS_PLAN_TEMPLATES
    .sort(() => 0.5 - Math.random())
    .slice(0, count);

  selectedTemplates.forEach((template, index) => {
    const createdDate = new Date(now.getTime() - randomInt(0, 90 * 24 * 60 * 60 * 1000));

    const businessPlan: BusinessPlan = {
      id: generateId(),
      title: template.title,
      date: createdDate.toISOString(),
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      createdBy: `user-${randomInt(1, 5)}`,
      updatedBy: `user-${randomInt(1, 5)}`
    };

    businessPlans.push(businessPlan);
  });

  return businessPlans;
}