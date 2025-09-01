/**
 * QUATRIÈME VAGUE : Génération des CVP et Working Backwards
 * - CVP
 * - WorkingBackwardsAnalysis
 * - WorkingBackwardsPostIts
 */

import {
  CVP,
  CVPStatus,
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt as BaseWorkingBackwardsPostIt,
  WorkingBackwardsQuestion,
  WORKING_BACKWARDS_QUESTIONS
} from '../../src/domains/cvp/types/index';

import { PackagedOffering } from '../../src/shared/types/index';
import { generateId, generateTimestamp, randomChoice, randomChoices, randomInt } from './config';

// Type étendu pour le script avec analysisId
interface WorkingBackwardsPostIt extends BaseWorkingBackwardsPostIt {
  analysisId: string;
}

// Templates de CVP
const CVP_TEMPLATES = [
  {
    title: 'Plateforme Analytics Cloud pour le Retail',
    description: 'Solution complète d\'analytics en temps réel pour optimiser les performances des retailers',
    targetCustomer: 'Retailers moyens et grands comptes',
    problemStatement: 'Les retailers peinent à exploiter leurs données pour optimiser leurs ventes et leur expérience client',
    valueProposition: 'Plateforme analytics clé en main qui transforme vos données en insights actionnables pour augmenter vos ventes de 15-25%',
    keyBenefits: [
      'Analyse temps réel des comportements clients',
      'Optimisation automatique des stocks',
      'Personnalisation des recommandations',
      'Tableaux de bord exécutifs intuitifs'
    ],
    differentiators: [
      'Déploiement en moins de 4 semaines',
      'ROI garanti sous 6 mois',
      'Intégration native avec les systèmes retail',
      'Support 24/7 par des experts retail'
    ],
    targetMarketSize: '2.5B€ en Europe',
    competitiveAdvantage: 'Seule solution combinant expertise retail et maîtrise technique AWS'
  },
  {
    title: 'Migration Cloud Sécurisée pour la Finance',
    description: 'Service de migration cloud spécialisé pour les institutions financières avec conformité réglementaire',
    targetCustomer: 'Banques, assurances et fintechs',
    problemStatement: 'Les institutions financières veulent migrer vers le cloud mais sont bloquées par les contraintes réglementaires',
    valueProposition: 'Migration cloud 100% conforme aux réglementations financières avec réduction des coûts IT de 30-40%',
    keyBenefits: [
      'Conformité ACPR, EBA, PCI-DSS garantie',
      'Réduction des coûts opérationnels',
      'Amélioration de la résilience',
      'Accélération du time-to-market'
    ],
    differentiators: [
      'Certification ISO 27001 et SOC2',
      'Équipe d\'experts réglementation financière',
      'Méthodologie éprouvée sur 50+ migrations',
      'Partenariat privilégié avec AWS Financial Services'
    ],
    targetMarketSize: '1.8B€ en France',
    competitiveAdvantage: 'Seul acteur combinant expertise cloud et connaissance approfondie de la réglementation financière'
  }
];

export function generateCVPs(packagedOfferings: PackagedOffering[]): CVP[] {
  const cvps: CVP[] = [];
  const now = generateTimestamp();

  // Sélectionner quelques offres packagées pour créer des CVP
  const selectedOfferings = randomChoices(packagedOfferings, Math.min(2, packagedOfferings.length));

  selectedOfferings.forEach((offering, index) => {
    const template = CVP_TEMPLATES[index % CVP_TEMPLATES.length];
    
    console.log(`📋 CVP générée: ${template.title} (liée à: ${offering.name})`);

    const cvp: CVP = {
      id: generateId(),
      title: template.title,
      packagedOfferingId: offering.id,
      status: randomChoice(['draft', 'active', 'inactive', 'archived'] as CVPStatus[]),
      createdAt: now,
      updatedAt: now,
      createdBy: `user-${randomInt(1, 5)}`,
      updatedBy: `user-${randomInt(1, 5)}`
    };

    cvps.push(cvp);
  });

  return cvps;
}

export function generateWorkingBackwardsAnalyses(cvps: CVP[]): WorkingBackwardsAnalysis[] {
  const analyses: WorkingBackwardsAnalysis[] = [];
  const now = generateTimestamp();

  cvps.forEach(cvp => {
    const analysisTitle = `Analyse Working Backwards - ${cvp.title.split(' ').slice(0, 3).join(' ')}`;
    
    console.log(`🔄 Analyse Working Backwards générée: ${analysisTitle}`);

    const analysis: WorkingBackwardsAnalysis = {
      id: generateId(),
      cvpId: cvp.id,
      title: analysisTitle,
      description: `Analyse Working Backwards pour la CVP "${cvp.title}" afin de valider la proposition de valeur et identifier les étapes de développement`,
      postIts: [], // Sera rempli par generateWorkingBackwardsPostIts
      currentStep: 'customer',
      isCompleted: randomChoice([true, false]),
      createdAt: now,
      updatedAt: now,
      createdBy: `user-${randomInt(1, 5)}`,
      updatedBy: `user-${randomInt(1, 5)}`
    };

    analyses.push(analysis);
  });

  return analyses;
}

export function generateWorkingBackwardsPostIts(analyses: WorkingBackwardsAnalysis[]): WorkingBackwardsPostIt[] {
  const postIts: WorkingBackwardsPostIt[] = [];
  const now = generateTimestamp();

  analyses.forEach(analysis => {
    const isRetail = analysis.title.toLowerCase().includes('retail') || analysis.title.toLowerCase().includes('analytics');
    
    // Générer des post-its pour chaque question
    WORKING_BACKWARDS_QUESTIONS.forEach(questionObj => {
      const postItCount = randomInt(3, 5); // 3-5 post-its par question
      
      for (let i = 0; i < postItCount; i++) {
        const content = generatePostItContent(questionObj.value, isRetail, i);
        
        const postIt: WorkingBackwardsPostIt = {
          id: generateId(),
          analysisId: analysis.id,
          question: questionObj.value,
          content,
          votes: randomInt(0, 5),
          position: {
            x: randomInt(50, 800),
            y: randomInt(50, 600)
          },
          connections: [],
          stackChildren: [],
          stackOrder: 0,
          connectionsRight: [],
          connectionsLeft: [],
          createdAt: now,
          updatedAt: now,
          createdBy: `user-${randomInt(1, 5)}`,
          updatedBy: `user-${randomInt(1, 5)}`
        };

        postIts.push(postIt);
      }
    });

    console.log(`📝 ${WORKING_BACKWARDS_QUESTIONS.length * 4} post-its générés pour: ${analysis.title}`);
  });

  // Générer des connexions entre post-its
  generatePostItConnections(postIts);

  return postIts;
}

function generatePostItContent(question: WorkingBackwardsQuestion, isRetail: boolean, index: number): string {
  const templates = {
    customer: isRetail ? [
      'Directeur Marketing retail',
      'Responsable e-commerce',
      'Analyste business retail',
      'Chief Data Officer retail',
      'Directeur des ventes'
    ] : [
      'DSI banque/assurance',
      'Responsable conformité',
      'Directeur des risques',
      'CTO fintech',
      'Responsable transformation digitale'
    ],
    
    problem: isRetail ? [
      'Données clients dispersées dans plusieurs systèmes',
      'Pas de vision temps réel des performances',
      'Difficile d\'identifier les tendances de vente',
      'Recommandations produits peu efficaces',
      'Gestion des stocks non optimisée'
    ] : [
      'Migration cloud bloquée par la réglementation',
      'Coûts IT en constante augmentation',
      'Systèmes legacy difficiles à maintenir',
      'Conformité réglementaire complexe à gérer',
      'Manque d\'agilité pour innover'
    ],
    
    big_idea: isRetail ? [
      'Plateforme analytics unifiée temps réel',
      'IA pour recommandations personnalisées',
      'Tableaux de bord prédictifs',
      'Optimisation automatique des stocks',
      'Analyse comportementale avancée'
    ] : [
      'Migration cloud 100% conforme',
      'Architecture sécurisée by design',
      'Automatisation de la conformité',
      'Réduction drastique des coûts',
      'Plateforme d\'innovation sécurisée'
    ],
    
    validation: isRetail ? [
      'ROI mesuré sur 3 pilotes clients',
      'Augmentation ventes de 15-25%',
      'Réduction temps d\'analyse de 80%',
      'Satisfaction client > 90%',
      'Déploiement en moins de 4 semaines'
    ] : [
      'Conformité validée par régulateurs',
      'Réduction coûts IT de 30-40%',
      'Certification sécurité obtenue',
      'Migration sans interruption service',
      'Audit de sécurité réussi'
    ],
    
    experience: isRetail ? [
      'Interface intuitive pour les métiers',
      'Alertes automatiques sur anomalies',
      'Rapports exécutifs en un clic',
      'Intégration transparente avec SI existant',
      'Formation équipes en 2 jours'
    ] : [
      'Migration transparente pour utilisateurs',
      'Monitoring continu de la conformité',
      'Support 24/7 par experts réglementaires',
      'Documentation complète des processus',
      'Formation équipes IT spécialisée'
    ]
  };

  const questionTemplates = templates[question] || ['Contenu générique'];
  return questionTemplates[index % questionTemplates.length];
}

function generatePostItConnections(postIts: WorkingBackwardsPostIt[]): void {
  // Grouper les post-its par analyse
  const postItsByAnalysis = postIts.reduce((acc, postIt) => {
    if (!acc[postIt.analysisId]) acc[postIt.analysisId] = [];
    acc[postIt.analysisId].push(postIt);
    return acc;
  }, {} as Record<string, WorkingBackwardsPostIt[]>);

  // Générer des connexions pour chaque analyse selon les nouvelles règles
  Object.values(postItsByAnalysis).forEach(analysisPostIts => {
    // Grouper les post-its par question
    const postItsByQuestion = analysisPostIts.reduce((acc, postIt) => {
      if (!acc[postIt.question]) acc[postIt.question] = [];
      acc[postIt.question].push(postIt);
      return acc;
    }, {} as Record<WorkingBackwardsQuestion, WorkingBackwardsPostIt[]>);

    // Règles de connexion : customer → problem et problem → big_idea uniquement
    
    // Connexions customer → problem
    const customerPostIts = postItsByQuestion.customer || [];
    const problemPostIts = postItsByQuestion.problem || [];
    
    if (customerPostIts.length > 0 && problemPostIts.length > 0) {
      // Créer 2-4 connexions customer → problem
      const connectionCount = Math.min(randomInt(2, 4), customerPostIts.length * problemPostIts.length);
      
      for (let i = 0; i < connectionCount; i++) {
        const sourcePostIt = randomChoice(customerPostIts);
        const targetPostIt = randomChoice(problemPostIts);
        
        if (sourcePostIt && targetPostIt) {
          // Vérifier qu'on n'a pas déjà cette connexion
          if (!sourcePostIt.connectionsRight) sourcePostIt.connectionsRight = [];
          if (!targetPostIt.connectionsLeft) targetPostIt.connectionsLeft = [];
          
          if (!sourcePostIt.connectionsRight.includes(targetPostIt.id)) {
            sourcePostIt.connectionsRight.push(targetPostIt.id);
            targetPostIt.connectionsLeft.push(sourcePostIt.id);
          }
        }
      }
    }
    
    // Connexions problem → big_idea
    const bigIdeaPostIts = postItsByQuestion.big_idea || [];
    
    if (problemPostIts.length > 0 && bigIdeaPostIts.length > 0) {
      // Créer 2-4 connexions problem → big_idea
      const connectionCount = Math.min(randomInt(2, 4), problemPostIts.length * bigIdeaPostIts.length);
      
      for (let i = 0; i < connectionCount; i++) {
        const sourcePostIt = randomChoice(problemPostIts);
        const targetPostIt = randomChoice(bigIdeaPostIts);
        
        if (sourcePostIt && targetPostIt) {
          // Vérifier qu'on n'a pas déjà cette connexion
          if (!sourcePostIt.connectionsRight) sourcePostIt.connectionsRight = [];
          if (!targetPostIt.connectionsLeft) targetPostIt.connectionsLeft = [];
          
          if (!sourcePostIt.connectionsRight.includes(targetPostIt.id)) {
            sourcePostIt.connectionsRight.push(targetPostIt.id);
            targetPostIt.connectionsLeft.push(sourcePostIt.id);
          }
        }
      }
    }
    
    // Note : experience et validation ne peuvent pas créer de connexions
  });
}