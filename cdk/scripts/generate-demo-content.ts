#!/usr/bin/env ts-node

/**
 * Script de génération de contenu de démonstration
 *
 * Ce script génère :
 * - 113 références clients
 * - 14 package offerings (avec références aux clients)
 * - 9 APN designations (avec références aux clients et package offerings)
 * - 2 matrices de solution (avec mix d'offres packagées, références client et descriptions manuelles)
 *
 * Usage: npm run generate-demo-content
 */

import { randomUUID } from 'crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, BatchWriteCommand } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';
import {
  CustomerReference,
  PackagedOffering,
  APNDesignation,
  SolutionMatrix,
  MatrixCell,
  CellContent,
  LinkedEntity,
  ContactPerson,
  CustomerReferenceStatus,
  PackagedOfferingStatus,
  APNDesignationStatus,
  APNDesignationType,
  SolutionMatrixStatus,
  AVAILABLE_DESIGNATIONS,
  RoadmapConfig,
  RoadmapWorkstream,
  RoadmapActivity,
  RoadmapMilestone,
  DEFAULT_WORKSTREAMS,
  DEFAULT_WORKSTREAM_COLORS
} from '../src/shared/types/index';

// Import des types CVP et Working Backwards
import {
  CVP,
  CVPStatus,
  WorkingBackwardsAnalysis,
  WorkingBackwardsPostIt as BaseWorkingBackwardsPostIt,
  WorkingBackwardsQuestion,
  WORKING_BACKWARDS_QUESTIONS
} from '../src/domains/cvp/types/index';

// Type étendu pour le script avec analysisId
interface WorkingBackwardsPostIt extends BaseWorkingBackwardsPostIt {
  analysisId: string;
}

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
  CUSTOMER_REFERENCES: 'CustomerReferences',
  PACKAGED_OFFERINGS: 'PackagedOfferings',
  APN_DESIGNATIONS: 'APNDesignations',
  SOLUTION_MATRIX: 'SolutionMatrix',
  CVP: 'CVP',
  WORKING_BACKWARDS_ANALYSIS: 'WorkingBackwardsAnalysis',
  WORKING_BACKWARDS_POSTITS: 'WorkingBackwardsPostIt'
};

// Données de base pour la génération
const INDUSTRIES = [
  'Technology', 'Finance', 'Healthcare', 'Retail', 'Manufacturing',
  'Education', 'Government', 'Media', 'Transportation', 'Energy',
  'Real Estate', 'Non-Profit', 'Automotive', 'Telecommunications'
];

const REGIONS = [
  'North America', 'Europe', 'Asia Pacific', 'Latin America',
  'Middle East', 'Africa', 'Global'
];

const AWS_SERVICES = [
  'EC2', 'Lambda', 'S3', 'DynamoDB', 'RDS', 'API Gateway',
  'CloudFront', 'VPC', 'IAM', 'Cognito', 'SQS', 'SNS',
  'CloudWatch', 'CloudFormation', 'ECS', 'EKS', 'Fargate'
];

const COMPANY_NAMES = [
  'TechCorp Solutions', 'Global Finance Ltd', 'HealthTech Innovations',
  'RetailMax Systems', 'Manufacturing Pro', 'EduTech Platform',
  'GovCloud Services', 'MediaStream Corp', 'TransLogistics Inc',
  'EnergyFlow Systems', 'PropTech Solutions', 'CharityConnect',
  'AutoTech Industries', 'TelecomNext', 'DataAnalytics Pro',
  'CloudFirst Corp', 'SecureBank Systems', 'MedDevice Solutions',
  'ShopSmart Technologies', 'IndustrialIoT Corp', 'LearnOnline Platform',
  'CityServices Tech', 'StreamMedia Solutions', 'LogiTech Transport',
  'GreenEnergy Systems', 'RealEstate Digital', 'NonProfit Cloud',
  'SmartCar Technologies', 'ConnectTel Systems', 'FinanceSecure Corp',
  'HealthCloud Solutions', 'RetailAnalytics Inc', 'ManufacturingAI',
  'EduCloud Platform', 'GovTech Solutions', 'MediaCloud Corp',
  'TransportTech Inc', 'EnergyAnalytics', 'PropCloud Systems',
  'CharityTech Solutions', 'AutoCloud Corp', 'TelecomCloud Inc',
  'DataSecure Systems', 'CloudAnalytics Pro', 'BankTech Solutions',
  'MedCloud Innovations', 'ShopCloud Technologies', 'IndustrialCloud',
  'LearnTech Platform', 'CityCloud Services', 'StreamTech Solutions',
  'LogiCloud Transport', 'GreenTech Systems', 'RealCloud Digital',
  'NonProfitTech', 'SmartTech Industries', 'ConnectCloud Systems',
  'SecureFinance Corp', 'HealthTech Cloud', 'RetailTech Inc',
  'ManufacturingCloud', 'EduTech Solutions', 'GovCloud Corp',
  'MediaTech Solutions', 'TransportCloud Inc', 'EnergyTech Systems',
  'PropTech Digital', 'CharityCloud Solutions', 'AutoTech Cloud',
  'TelecomTech Corp', 'DataCloud Systems', 'AnalyticsCloud Pro',
  'BankCloud Solutions', 'MedTech Innovations', 'ShopTech Cloud',
  'IndustrialTech Corp', 'LearnCloud Platform', 'CityTech Solutions',
  'StreamCloud Corp', 'LogiTech Cloud', 'GreenCloud Systems',
  'RealTech Digital', 'NonProfitCloud', 'SmartCloud Industries',
  'ConnectTech Systems', 'SecureCloud Corp', 'HealthAnalytics',
  'RetailCloud Inc', 'ManufacturingTech', 'EduAnalytics Platform',
  'GovAnalytics Corp', 'MediaAnalytics Solutions', 'TransportAnalytics',
  'EnergyCloud Systems', 'PropAnalytics Digital', 'CharityAnalytics',
  'AutoAnalytics Corp', 'TelecomAnalytics', 'DataTech Systems',
  'CloudTech Pro', 'BankAnalytics Solutions', 'MedAnalytics Corp',
  'ShopAnalytics Tech', 'IndustrialAnalytics', 'LearnAnalytics',
  'CityAnalytics Tech', 'StreamAnalytics Corp', 'LogiAnalytics',
  'GreenAnalytics Systems', 'RealAnalytics Digital', 'NonProfitAnalytics',
  'SmartAnalytics Corp', 'ConnectAnalytics', 'SecureAnalytics Corp',
  'HealthData Solutions', 'RetailData Inc', 'ManufacturingData',
  'EduData Platform', 'GovData Corp', 'MediaData Solutions',
  'TransportData Inc', 'EnergyData Systems', 'PropData Digital',
  'CharityData Solutions', 'AutoData Corp', 'TelecomData Inc',
  'DataFlow Systems', 'CloudData Pro', 'BankData Solutions'
];

const PROJECT_TYPES = [
  'Cloud Migration', 'Digital Transformation', 'Data Analytics Platform',
  'Serverless Architecture', 'Microservices Implementation', 'DevOps Automation',
  'Security Enhancement', 'Cost Optimization', 'Performance Optimization',
  'Disaster Recovery', 'Multi-Region Deployment', 'Container Orchestration',
  'Machine Learning Pipeline', 'Real-time Analytics', 'API Modernization'
];

const PACKAGE_CATEGORIES = [
  'Cloud Migration', 'Data & Analytics', 'DevOps & Automation',
  'Security & Compliance', 'Serverless Solutions', 'Container Solutions',
  'Machine Learning', 'IoT Solutions', 'API Development', 'Monitoring & Observability'
];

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

function generateTimestamp(): string {
  return new Date().toISOString();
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

function generateEmail(name: string, company: string): string {
  const firstName = name.split(' ')[0].toLowerCase();
  const companyDomain = company.toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .substring(0, 10);
  return `${firstName}@${companyDomain}.com`;
}

function generatePhone(): string {
  const formats = [
    '+1-555-###-####',
    '+33-1-##-##-##-##',
    '+44-20-####-####',
    '+49-30-########'
  ];
  const format = randomChoice(formats);
  return format.replace(/#/g, () => Math.floor(Math.random() * 10).toString());
}

// Génération des données
function generateCustomerReferences(count: number): CustomerReference[] {
  const references: CustomerReference[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const clientName = randomChoice(COMPANY_NAMES);
    const projectType = randomChoice(PROJECT_TYPES);
    const industry = randomChoice(INDUSTRIES);
    const region = randomChoice(REGIONS);
    const services = randomChoices(AWS_SERVICES, randomInt(3, 8));
    const createdDate = new Date(now.getTime() - randomInt(0, 365 * 24 * 60 * 60 * 1000));

    const contactName = `${randomChoice(['John', 'Jane', 'Michael', 'Sarah', 'David', 'Lisa', 'Robert', 'Emily'])} ${randomChoice(['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis'])}`;

    const contactPerson: ContactPerson = {
      name: contactName,
      title: randomChoice(['CTO', 'IT Director', 'VP Engineering', 'Lead Architect', 'DevOps Manager']),
      email: generateEmail(contactName, clientName),
      phone: generatePhone()
    };

    const outcomes = [
      `Reduced infrastructure costs by ${randomInt(20, 60)}%`,
      `Improved application performance by ${randomInt(30, 80)}%`,
      `Reduced deployment time by ${randomInt(40, 90)}%`,
      `Enhanced security posture`,
      `Achieved 99.9% uptime`,
      `Scaled to handle ${randomInt(10, 100)}x more traffic`
    ];

    const reference: CustomerReference = {
      id: generateId(),
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      clientName,
      projectName: `${clientName} ${projectType}`,
      description: `Comprehensive ${projectType.toLowerCase()} project for ${clientName} in the ${industry.toLowerCase()} sector. This project involved modernizing their infrastructure using AWS services to improve scalability, security, and cost-effectiveness. The solution leveraged ${services.slice(0, 3).join(', ')} and other AWS services to deliver a robust, cloud-native architecture.`,
      industry,
      region,
      services,
      outcomes: randomChoices(outcomes, randomInt(2, 4)),
      testimonial: `"The team delivered exceptional results, transforming our infrastructure and significantly improving our operational efficiency. The ${projectType.toLowerCase()} was completed on time and exceeded our expectations." - ${contactName}, ${contactPerson.title}`,
      contactPerson,
      status: randomChoice(['active', 'active', 'active', 'inactive'] as CustomerReferenceStatus[]),
      isPublic: Math.random() > 0.3, // 70% public
      publishedDate: Math.random() > 0.5 ? createdDate.toISOString() : undefined,
      tags: [
        industry.toLowerCase(),
        region.toLowerCase().replace(' ', '-'),
        ...services.slice(0, 3).map(s => s.toLowerCase())
      ],
      logoUrl: `https://logo.clearbit.com/${clientName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      caseStudyUrl: Math.random() > 0.7 ? `https://aws.amazon.com/solutions/case-studies/${clientName.toLowerCase().replace(/[^a-z0-9]/g, '-')}/` : undefined
    };

    references.push(reference);
  }

  return references;
}

function generatePackagedOfferings(count: number, customerReferences: CustomerReference[]): PackagedOffering[] {
  const offerings: PackagedOffering[] = [];
  const now = new Date();

  const offeringTemplates = [
    {
      name: 'AWS Cloud Migration Accelerator',
      category: 'Cloud Migration',
      description: 'Comprehensive cloud migration service to move your workloads to AWS with minimal downtime and maximum efficiency.',
      services: ['EC2', 'S3', 'RDS', 'VPC', 'CloudFormation'],
      features: ['Assessment & Planning', 'Migration Strategy', 'Automated Migration Tools', 'Testing & Validation'],
      duration: { min: 8, max: 16, unit: 'weeks' as const }
    },
    {
      name: 'Serverless Application Development',
      category: 'Serverless Solutions',
      description: 'Build scalable, cost-effective applications using AWS serverless technologies.',
      services: ['Lambda', 'API Gateway', 'DynamoDB', 'S3', 'CloudWatch'],
      features: ['Event-driven Architecture', 'Auto-scaling', 'Pay-per-use Model', 'Monitoring & Logging'],
      duration: { min: 6, max: 12, unit: 'weeks' as const }
    },
    {
      name: 'Data Analytics Platform',
      category: 'Data & Analytics',
      description: 'End-to-end data analytics solution for real-time insights and business intelligence.',
      services: ['Kinesis', 'Glue', 'Athena', 'QuickSight', 'S3'],
      features: ['Real-time Processing', 'Data Lake Architecture', 'Interactive Dashboards', 'ML Integration'],
      duration: { min: 10, max: 20, unit: 'weeks' as const }
    },
    {
      name: 'DevOps Automation Suite',
      category: 'DevOps & Automation',
      description: 'Complete CI/CD pipeline implementation with infrastructure as code.',
      services: ['CodePipeline', 'CodeBuild', 'CodeDeploy', 'CloudFormation', 'ECR'],
      features: ['Automated Testing', 'Infrastructure as Code', 'Blue-Green Deployment', 'Monitoring'],
      duration: { min: 4, max: 8, unit: 'weeks' as const }
    },
    {
      name: 'Container Orchestration Platform',
      category: 'Container Solutions',
      description: 'Kubernetes-based container platform for microservices architecture.',
      services: ['EKS', 'ECR', 'Fargate', 'Load Balancer', 'CloudWatch'],
      features: ['Auto-scaling', 'Service Mesh', 'Security Scanning', 'Multi-AZ Deployment'],
      duration: { min: 6, max: 14, unit: 'weeks' as const }
    },
    {
      name: 'Security & Compliance Framework',
      category: 'Security & Compliance',
      description: 'Comprehensive security implementation following AWS best practices and compliance standards.',
      services: ['IAM', 'WAF', 'Shield', 'KMS', 'CloudTrail'],
      features: ['Identity Management', 'Threat Detection', 'Compliance Monitoring', 'Encryption'],
      duration: { min: 8, max: 12, unit: 'weeks' as const }
    },
    {
      name: 'Machine Learning Pipeline',
      category: 'Machine Learning',
      description: 'End-to-end ML pipeline for model training, deployment, and monitoring.',
      services: ['SageMaker', 'Lambda', 'S3', 'Kinesis', 'CloudWatch'],
      features: ['Model Training', 'Automated Deployment', 'A/B Testing', 'Performance Monitoring'],
      duration: { min: 12, max: 24, unit: 'weeks' as const }
    },
    {
      name: 'IoT Data Processing Platform',
      category: 'IoT Solutions',
      description: 'Scalable IoT platform for device management and data processing.',
      services: ['IoT Core', 'Kinesis', 'Lambda', 'DynamoDB', 'QuickSight'],
      features: ['Device Management', 'Real-time Processing', 'Data Visualization', 'Alerting'],
      duration: { min: 10, max: 18, unit: 'weeks' as const }
    },
    {
      name: 'API Management Platform',
      category: 'API Development',
      description: 'Complete API lifecycle management with security and monitoring.',
      services: ['API Gateway', 'Lambda', 'Cognito', 'CloudWatch', 'WAF'],
      features: ['API Design', 'Authentication', 'Rate Limiting', 'Analytics'],
      duration: { min: 4, max: 10, unit: 'weeks' as const }
    },
    {
      name: 'Monitoring & Observability Suite',
      category: 'Monitoring & Observability',
      description: 'Comprehensive monitoring solution for applications and infrastructure.',
      services: ['CloudWatch', 'X-Ray', 'CloudTrail', 'SNS', 'Lambda'],
      features: ['Application Monitoring', 'Distributed Tracing', 'Alerting', 'Log Analysis'],
      duration: { min: 3, max: 6, unit: 'weeks' as const }
    }
  ];

  for (let i = 0; i < count; i++) {
    const template = offeringTemplates[i % offeringTemplates.length];
    const createdDate = new Date(now.getTime() - randomInt(0, 180 * 24 * 60 * 60 * 1000));

    // Sélectionner des références clients aléatoires (2-6 références par offering)
    const selectedReferences = randomChoices(customerReferences, randomInt(2, 6));
    const primaryReference = randomChoice(selectedReferences);

    const offering: PackagedOffering = {
      id: generateId(),
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      name: i > 9 ? `${template.name} v${Math.floor(i / 10) + 2}` : template.name,
      description: template.description,
      category: template.category,
      subcategory: randomChoice(['Standard', 'Premium', 'Enterprise']),
      services: template.services,
      features: template.features,
      benefits: [
        'Faster time to market',
        'Reduced operational costs',
        'Improved scalability',
        'Enhanced security',
        'Better performance'
      ],
      targetAudience: [
        randomChoice(['Startups', 'SMBs', 'Enterprise']),
        randomChoice(['Technology', 'Finance', 'Healthcare', 'Retail'])
      ],
      prerequisites: [
        'AWS Account setup',
        'Basic cloud knowledge',
        'Dedicated project team'
      ],
      deliverables: [
        'Architecture documentation',
        'Implementation guide',
        'Training materials',
        'Support documentation'
      ],
      duration: template.duration,
      pricing: {
        model: randomChoice(['fixed', 'hourly', 'custom']),
        amount: Math.random() > 0.5 ? randomInt(50000, 500000) : undefined,
        currency: 'USD',
        description: 'Pricing varies based on scope and requirements'
      },
      status: randomChoice(['active', 'active', 'active', 'review', 'draft'] as PackagedOfferingStatus[]),
      tags: [
        template.category.toLowerCase().replace(' ', '-'),
        ...template.services.slice(0, 3).map(s => s.toLowerCase())
      ],
      documentationUrl: `https://docs.company.com/offerings/${template.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      salesSheetUrl: `https://sales.company.com/sheets/${template.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}.pdf`,
      primaryCustomerReferenceId: primaryReference.id,
      customerReferenceIds: selectedReferences.map(ref => ref.id),
      apn: Math.random() > 0.5 ? {
        ftr: Math.random() > 0.5,
        fieldReadyKit: Math.random() > 0.7 ? {
          salesKitUrl: `https://private.company.com/apn/sales-kit-${generateId()}.pdf`,
          techKitUrl: `https://private.company.com/apn/tech-kit-${generateId()}.pdf`
        } : undefined,
        solutionId: Math.random() > 0.6 ? `S-${randomInt(100000, 999999)}` : undefined
      } : undefined
    };

    offerings.push(offering);
  }

  return offerings;
}

function generateAPNDesignations(count: number, customerReferences: CustomerReference[], packagedOfferings: PackagedOffering[]): APNDesignation[] {
  const designations: APNDesignation[] = [];
  const now = new Date();

  const designationTemplates = [
    { type: 'Competency' as APNDesignationType, designation: 'Migration Competency' },
    { type: 'Competency' as APNDesignationType, designation: 'Data & Analytics Competency' },
    { type: 'Competency' as APNDesignationType, designation: 'DevOps Competency' },
    { type: 'Competency' as APNDesignationType, designation: 'Security Competency' },
    { type: 'Competency' as APNDesignationType, designation: 'Serverless Competency' },
    { type: 'Service Delivery' as APNDesignationType, designation: 'Migration Consulting Services' },
    { type: 'Service Delivery' as APNDesignationType, designation: 'Application Development Services' },
    { type: 'Service Ready' as APNDesignationType, designation: 'Well-Architected Review' },
    { type: 'MSP' as APNDesignationType, designation: 'Managed Service Provider (MSP)' }
  ];

  for (let i = 0; i < count; i++) {
    const template = designationTemplates[i % designationTemplates.length];
    const createdDate = new Date(now.getTime() - randomInt(0, 365 * 24 * 60 * 60 * 1000));

    // Sélectionner des références clients (max 4)
    const selectedReferences = randomChoices(customerReferences, randomInt(2, 4));

    // Sélectionner une offre packagée associée (optionnel)
    const associatedOffering = Math.random() > 0.3 ? randomChoice(packagedOfferings) : undefined;

    const statuses: APNDesignationStatus[] = ['à démarrer', 'en cours', 'soumise', 'passée', 'archivée'];
    const status = randomChoice(statuses);

    let dateObtention: string | undefined;
    let dateRenouvellement: string | undefined;

    if (status === 'passée') {
      dateObtention = new Date(createdDate.getTime() + randomInt(30, 180) * 24 * 60 * 60 * 1000).toISOString();
      dateRenouvellement = new Date(new Date(dateObtention).getTime() + 365 * 24 * 60 * 60 * 1000).toISOString();
    }

    const designation: APNDesignation = {
      id: generateId(),
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      nom: `${template.designation} ${i > 8 ? `(${Math.floor(i / 9) + 1})` : ''}`,
      type: template.type,
      designation: template.designation,
      statut: status,
      dateObtention,
      dateRenouvellement,
      customerReferenceIds: selectedReferences.map(ref => ref.id),
      packagedOfferingId: associatedOffering?.id
    };

    designations.push(designation);
  }

  return designations;
}

// Génération des roadmaps
function generateRoadmapConfig(startQuarter: string, endQuarter: string): RoadmapConfig {
  const now = new Date();

  // Générer les chantiers avec des couleurs par défaut
  const workstreams: RoadmapWorkstream[] = DEFAULT_WORKSTREAMS.map((template, index) => {
    const workstream: RoadmapWorkstream = {
      id: generateId(),
      name: template.name,
      color: template.color,
      activities: [],
      milestones: [],
      order: index
    };

    // Générer des activités pour chaque chantier
    const activities = generateActivitiesForWorkstream(workstream.name, startQuarter, endQuarter);
    workstream.activities = activities;

    // Générer des jalons pour chaque chantier
    const milestones = generateMilestonesForWorkstream(workstream.name, startQuarter, endQuarter);
    workstream.milestones = milestones;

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

  // Définir les activités par chantier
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

  // Générer 3-5 activités par chantier
  const activityCount = randomInt(3, 5);
  const selectedTemplates = randomChoices(templates, activityCount);

  selectedTemplates.forEach((template, index) => {
    // Calculer des dates réalistes sur la période
    const startDate = generateRandomDateInQuarterRange(startQuarter, endQuarter, index / selectedTemplates.length);
    const endDate = generateRandomDateInQuarterRange(startQuarter, endQuarter, (index + 0.5) / selectedTemplates.length);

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

function generateMilestonesForWorkstream(workstreamName: string, startQuarter: string, endQuarter: string): RoadmapMilestone[] {
  const milestones: RoadmapMilestone[] = [];
  const now = new Date();

  // Définir les jalons par chantier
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

  // Générer 2-3 jalons par chantier
  const milestoneCount = randomInt(2, 3);
  const selectedTemplates = randomChoices(templates, milestoneCount);

  selectedTemplates.forEach((template, index) => {
    // Calculer des dates de jalons réparties sur la période
    const date = generateRandomDateInQuarterRange(startQuarter, endQuarter, (index + 1) / (selectedTemplates.length + 1));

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
  const endDate = quarterToDate(endQuarter, true); // Fin du trimestre

  const timeDiff = endDate.getTime() - startDate.getTime();
  const randomTime = startDate.getTime() + (timeDiff * position);

  return new Date(randomTime);
}

function quarterToDate(quarter: string, endOfQuarter: boolean = false): Date {
  const [q, year] = quarter.split(' ');
  const quarterNum = parseInt(q.replace('Q', ''));
  const yearNum = parseInt(year);

  const month = (quarterNum - 1) * 3; // Q1=0, Q2=3, Q3=6, Q4=9

  if (endOfQuarter) {
    // Dernier jour du trimestre
    return new Date(yearNum, month + 3, 0); // 0 = dernier jour du mois précédent
  } else {
    // Premier jour du trimestre
    return new Date(yearNum, month, 1);
  }
}

function generateSolutionMatrices(customerReferences: CustomerReference[], packagedOfferings: PackagedOffering[]): SolutionMatrix[] {
  const matrices: SolutionMatrix[] = [];
  const now = new Date();

  // Matrice 1: Solutions par Gammes de Services et Secteurs Clients
  // Horizontaux = gammes de services (lignes) | Verticaux = secteurs clients (colonnes)
  const matrix1Horizontals = ['Data & Analytics', 'Cloud Migration', 'DevOps & Automation', 'Security & Compliance', 'AI/ML & Serverless'];
  const matrix1Verticals = ['Finance', 'Healthcare', 'Retail', 'Manufacturing', 'Government'];

  const matrix1Cells: MatrixCell[][] = [];

  // Parcourir les lignes (horizontaux = technologies)
  for (let h = 0; h < matrix1Horizontals.length; h++) {
    const row: MatrixCell[] = [];
    // Parcourir les colonnes (verticaux = secteurs)
    for (let v = 0; v < matrix1Verticals.length; v++) {
      // Sélectionner des références clients par secteur (colonnes)
      const relevantReferences = customerReferences
        .filter(ref => ref.industry.toLowerCase().includes(matrix1Verticals[v].toLowerCase()))
        .slice(0, randomInt(1, 3));

      // Sélectionner des offres par technologie (lignes)
      const relevantOfferings = packagedOfferings
        .filter(off =>
          off.category.toLowerCase().includes(matrix1Horizontals[h].toLowerCase().split(' ')[0]) ||
          off.name.toLowerCase().includes(matrix1Horizontals[h].toLowerCase().split(' ')[0])
        )
        .slice(0, randomInt(0, 2));

      const linkedReferences: LinkedEntity[] = relevantReferences.map(ref => ({
        type: 'customer-reference' as const,
        id: ref.id,
        displayName: ref.clientName,
        addedAt: now.toISOString(),
        addedBy: 'demo-generator'
      }));

      const linkedOfferings: LinkedEntity[] = relevantOfferings.map(off => ({
        type: 'packaged-offering' as const,
        id: off.id,
        displayName: off.name,
        addedAt: now.toISOString(),
        addedBy: 'demo-generator'
      }));

      // Générer du contenu personnalisé pour certaines cellules
      const customTexts = [
        `Solutions ${matrix1Horizontals[h]} spécialisées pour le secteur ${matrix1Verticals[v]}`,
        `Expertise approfondie en ${matrix1Horizontals[h]} avec focus ${matrix1Verticals[v]}`,
        `Approche intégrée ${matrix1Horizontals[h]} adaptée aux enjeux ${matrix1Verticals[v]}`,
        `Solutions innovantes ${matrix1Horizontals[h]} pour transformer le secteur ${matrix1Verticals[v]}`
      ];

      const content: CellContent = {
        customText: Math.random() > 0.3 ? randomChoice(customTexts) : undefined,
        customNote: Math.random() > 0.7 ? `Note: Expertise renforcée dans ce domaine avec ${randomInt(3, 10)} projets réalisés` : undefined,
        linkedReferences,
        linkedOfferings,
        lastUpdated: now.toISOString(),
        updatedBy: 'demo-generator'
      };

      row.push({
        verticalIndex: v,    // Index de colonne (secteur)
        horizontalIndex: h,  // Index de ligne (technologie)
        content
      });
    }
    matrix1Cells.push(row);
  }

  const matrix1: SolutionMatrix = {
    id: generateId(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    version: 1,
    name: 'Solutions par Gammes de Services et Secteurs - Q1 2024',
    description: 'Matrice présentant nos gammes de services (lignes) organisées par secteur client (colonnes)',
    verticals: matrix1Verticals,     // Colonnes = secteurs
    horizontals: matrix1Horizontals, // Lignes = technologies
    cells: matrix1Cells,
    roadmap: generateRoadmapConfig('Q1 2024', 'Q4 2025'), // Roadmap sur 2 ans
    status: 'published' as SolutionMatrixStatus
  };

  matrices.push(matrix1);

  // Matrice 2: Solutions par Services AWS et Types d'Entreprises
  // Horizontaux = services AWS (lignes) | Verticaux = types d'entreprises (colonnes)
  const matrix2Horizontals = ['Compute & Storage', 'Database & Analytics', 'Networking & CDN', 'Security & Identity', 'Serverless & Containers'];
  const matrix2Verticals = ['Startup', 'SMB', 'Enterprise', 'Public Sector', 'Global Corp'];

  const matrix2Cells: MatrixCell[][] = [];

  // Parcourir les lignes (horizontaux = services AWS)
  for (let h = 0; h < matrix2Horizontals.length; h++) {
    const row: MatrixCell[] = [];
    // Parcourir les colonnes (verticaux = types d'entreprises)
    for (let v = 0; v < matrix2Verticals.length; v++) {
      // Sélectionner des références clients par type d'entreprise (colonnes)
      const relevantReferences = customerReferences
        .filter(ref => {
          const vertical = matrix2Verticals[v].toLowerCase();
          if (vertical.includes('startup')) {
            return ref.clientName.toLowerCase().includes('tech') || ref.clientName.toLowerCase().includes('start');
          }
          if (vertical.includes('smb')) {
            return ref.industry.toLowerCase().includes('retail') || ref.industry.toLowerCase().includes('education');
          }
          if (vertical.includes('enterprise')) {
            return ref.industry.toLowerCase().includes('finance') || ref.industry.toLowerCase().includes('manufacturing');
          }
          if (vertical.includes('public')) {
            return ref.industry.toLowerCase().includes('government') || ref.industry.toLowerCase().includes('education');
          }
          if (vertical.includes('global')) {
            return ref.region.toLowerCase().includes('global') || Math.random() > 0.6;
          }
          return Math.random() > 0.5;
        })
        .slice(0, randomInt(1, 2));

      // Sélectionner des offres par catégorie de service AWS (lignes)
      const relevantOfferings = packagedOfferings
        .filter(off => {
          const horizontal = matrix2Horizontals[h].toLowerCase();
          return off.services.some(service => {
            if (horizontal.includes('compute') || horizontal.includes('storage')) {
              return ['ec2', 's3', 'ebs', 'efs'].some(s => service.toLowerCase().includes(s));
            }
            if (horizontal.includes('database') || horizontal.includes('analytics')) {
              return ['rds', 'dynamodb', 'redshift', 'athena', 'glue'].some(s => service.toLowerCase().includes(s));
            }
            if (horizontal.includes('networking') || horizontal.includes('cdn')) {
              return ['vpc', 'cloudfront', 'route53', 'elb'].some(s => service.toLowerCase().includes(s));
            }
            if (horizontal.includes('security') || horizontal.includes('identity')) {
              return ['iam', 'cognito', 'waf', 'shield'].some(s => service.toLowerCase().includes(s));
            }
            if (horizontal.includes('serverless') || horizontal.includes('containers')) {
              return ['lambda', 'fargate', 'ecs', 'eks'].some(s => service.toLowerCase().includes(s));
            }
            return false;
          });
        })
        .slice(0, randomInt(0, 2));

      const linkedReferences: LinkedEntity[] = relevantReferences.map(ref => ({
        type: 'customer-reference' as const,
        id: ref.id,
        displayName: ref.clientName,
        addedAt: now.toISOString(),
        addedBy: 'demo-generator'
      }));

      const linkedOfferings: LinkedEntity[] = relevantOfferings.map(off => ({
        type: 'packaged-offering' as const,
        id: off.id,
        displayName: off.name,
        addedAt: now.toISOString(),
        addedBy: 'demo-generator'
      }));

      // Contenu personnalisé avec focus sur le type d'entreprise
      const enterpriseTexts = [
        `Solutions ${matrix2Horizontals[h]} adaptées aux ${matrix2Verticals[v]}`,
        `Expertise ${matrix2Horizontals[h]} pour les besoins ${matrix2Verticals[v]}`,
        `Approche ${matrix2Horizontals[h]} spécialisée ${matrix2Verticals[v]}`,
        `Solutions ${matrix2Horizontals[h]} sur mesure pour ${matrix2Verticals[v]}`
      ];

      const content: CellContent = {
        customText: Math.random() > 0.4 ? randomChoice(enterpriseTexts) : undefined,
        customNote: Math.random() > 0.8 ? `Approche adaptée à la taille et aux besoins spécifiques des ${matrix2Verticals[v]}` : undefined,
        linkedReferences,
        linkedOfferings,
        lastUpdated: now.toISOString(),
        updatedBy: 'demo-generator'
      };

      row.push({
        verticalIndex: v,    // Index de colonne (type d'entreprise)
        horizontalIndex: h,  // Index de ligne (service AWS)
        content
      });
    }
    matrix2Cells.push(row);
  }

  const matrix2: SolutionMatrix = {
    id: generateId(),
    createdAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 jours plus tôt
    updatedAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    version: 1,
    name: 'Solutions par Services AWS et Types d\'Entreprises - Q4 2023',
    description: 'Matrice présentant nos solutions AWS (lignes) organisées par type d\'entreprise cliente (colonnes)',
    verticals: matrix2Verticals,     // Colonnes = types d'entreprises
    horizontals: matrix2Horizontals, // Lignes = services AWS
    cells: matrix2Cells,
    roadmap: generateRoadmapConfig('Q4 2023', 'Q3 2025'), // Roadmap sur ~2 ans
    status: 'published' as SolutionMatrixStatus
  };

  matrices.push(matrix2);

  return matrices;
}

// ============================================================================
// GÉNÉRATION CVP ET WORKING BACKWARDS
// ============================================================================

function generateCVPs(packagedOfferings: PackagedOffering[]): CVP[] {
  const now = generateTimestamp();

  const cvpTemplates = [
    {
      title: 'Plateforme Analytics Cloud pour le Retail',
      description: 'Solution complète d\'analytics en temps réel pour optimiser l\'expérience client retail',
      category: 'Data & Analytics'
    },
    {
      title: 'Migration Cloud Sécurisée pour la Finance',
      description: 'Migration complète vers AWS avec conformité réglementaire pour institutions financières',
      category: 'Cloud Migration'
    }
  ];

  return cvpTemplates.map((template, index) => {
    // Trouver une offre packagée correspondante pour assurer la cohérence
    const relatedOffering = packagedOfferings.find(offering =>
      offering.category.toLowerCase().includes(template.category.toLowerCase().split(' ')[0])
    );

    const cvp: CVP = {
      id: generateId(),
      createdAt: now,
      updatedAt: now,
      title: template.title,
      packagedOfferingId: relatedOffering?.id,
      status: 'active' as CVPStatus
    };

    console.log(`📋 CVP générée: ${cvp.title}${relatedOffering ? ` (liée à: ${relatedOffering.name})` : ''}`);
    return cvp;
  });
}

function generateWorkingBackwardsAnalyses(cvps: CVP[]): WorkingBackwardsAnalysis[] {
  const now = generateTimestamp();

  const analysisTemplates = [
    {
      title: 'Analyse Working Backwards - Plateforme Analytics Retail',
      description: 'Analyse complète pour définir la proposition de valeur de notre plateforme analytics retail'
    },
    {
      title: 'Analyse Working Backwards - Migration Cloud Finance',
      description: 'Définition de la proposition de valeur pour notre offre de migration cloud sécurisée'
    }
  ];

  return cvps.map((cvp, index) => {
    const template = analysisTemplates[index];

    const analysis: WorkingBackwardsAnalysis = {
      id: generateId(),
      createdAt: now,
      updatedAt: now,
      cvpId: cvp.id,
      title: template.title,
      description: template.description,
      postIts: [], // Sera rempli par generateWorkingBackwardsPostIts
      currentStep: 'experience', // Analyse complète
      isCompleted: true
    };

    console.log(`🔄 Analyse Working Backwards générée: ${analysis.title}`);
    return analysis;
  });
}

function generateWorkingBackwardsPostIts(analyses: WorkingBackwardsAnalysis[]): WorkingBackwardsPostIt[] {
  const now = generateTimestamp();
  const allPostIts: WorkingBackwardsPostIt[] = [];

  const analysisTemplates = [
    {
      // Template pour Plateforme Analytics Retail
      postItContents: {
        customer: [
          'Directeurs Marketing des enseignes retail',
          'Responsables e-commerce des marques',
          'Analystes business des retailers',
          'CDO (Chief Data Officer) retail'
        ],
        problem: [
          'Données clients dispersées dans plusieurs systèmes',
          'Manque de vision temps réel du comportement client',
          'Difficultés à personnaliser l\'expérience',
          'ROI marketing difficile à mesurer'
        ],
        big_idea: [
          'Plateforme unifiée d\'analytics client temps réel',
          'IA prédictive pour recommandations personnalisées',
          'Dashboard exécutif avec KPIs métier',
          'API pour intégration avec systèmes existants'
        ],
        validation: [
          'Interviews avec 15 directeurs marketing retail',
          'POC avec 3 clients pilotes',
          'Analyse concurrentielle approfondie',
          'Étude ROI sur cas d\'usage réels'
        ],
        experience: [
          'Dashboard intuitif accessible en 2 clics',
          'Alertes proactives sur comportements clients',
          'Rapports automatisés personnalisables',
          'Formation équipe en 1 journée'
        ]
      }
    },
    {
      // Template pour Migration Cloud Finance
      postItContents: {
        customer: [
          'DSI des banques et assurances',
          'RSSI des institutions financières',
          'Directeurs IT des fintechs',
          'Responsables conformité réglementaire'
        ],
        problem: [
          'Infrastructure legacy coûteuse à maintenir',
          'Exigences réglementaires complexes (GDPR, PCI-DSS)',
          'Besoin d\'agilité pour innovation produit',
          'Risques de sécurité avec systèmes obsolètes'
        ],
        big_idea: [
          'Migration cloud avec conformité réglementaire intégrée',
          'Architecture sécurisée by design',
          'Automatisation des processus de conformité',
          'Réduction des coûts IT de 40%'
        ],
        validation: [
          'Audit sécurité avec 5 banques partenaires',
          'Certification conformité réglementaire',
          'Benchmark coûts vs infrastructure actuelle',
          'Validation architecture par experts AWS'
        ],
        experience: [
          'Migration transparente sans interruption service',
          'Monitoring sécurité 24/7 automatisé',
          'Rapports conformité générés automatiquement',
          'Support dédié pendant toute la migration'
        ]
      }
    }
  ];

  analyses.forEach((analysis, analysisIndex) => {
    const template = analysisTemplates[analysisIndex];
    const analysisPostIts: WorkingBackwardsPostIt[] = [];

    // Générer les post-its pour chaque question Working Backwards
    WORKING_BACKWARDS_QUESTIONS.forEach((questionConfig, questionIndex) => {
      const question = questionConfig.value;
      const contents = template.postItContents[question] || [];

      contents.forEach((content, contentIndex) => {
        const postIt: WorkingBackwardsPostIt = {
          id: generateId(),
          createdAt: now,
          updatedAt: now,
          analysisId: analysis.id, // AJOUT: ID de l'analyse associée
          content,
          question,
          votes: randomInt(0, 5),
          position: {
            x: questionIndex * 200 + 50, // Espacement horizontal par question
            y: contentIndex * 100 + 50   // Espacement vertical par post-it
          },
          connections: [],
          stackParentId: undefined,
          stackChildren: [],
          stackOrder: 0,
          connectionsRight: [],
          connectionsLeft: []
        };

        analysisPostIts.push(postIt);
        allPostIts.push(postIt);
      });
    });

    // Ajouter des connexions réalistes entre les post-its
    addRealisticConnections(analysisPostIts);

    // Mettre à jour l'analyse avec les post-its
    analysis.postIts = analysisPostIts;

    console.log(`📝 ${analysisPostIts.length} post-its générés pour: ${analysis.title}`);
  });

  return allPostIts;
}

function addRealisticConnections(postIts: WorkingBackwardsPostIt[]): void {
  // Grouper les post-its par question
  const postItsByQuestion: Record<WorkingBackwardsQuestion, WorkingBackwardsPostIt[]> = {
    customer: [],
    problem: [],
    big_idea: [],
    validation: [],
    experience: []
  };

  postIts.forEach(postIt => {
    postItsByQuestion[postIt.question].push(postIt);
  });

  // Créer des connexions logiques : customer -> problem -> big_idea -> validation -> experience
  const questionOrder: WorkingBackwardsQuestion[] = ['customer', 'problem', 'big_idea', 'validation', 'experience'];

  for (let i = 0; i < questionOrder.length - 1; i++) {
    const currentQuestion = questionOrder[i];
    const nextQuestion = questionOrder[i + 1];

    const currentPostIts = postItsByQuestion[currentQuestion];
    const nextPostIts = postItsByQuestion[nextQuestion];

    // Connecter quelques post-its entre questions adjacentes
    currentPostIts.forEach((sourcePostIt, index) => {
      if (index < nextPostIts.length && Math.random() > 0.3) { // 70% de chance de connexion
        const targetPostIt = nextPostIts[index] || nextPostIts[0];
        sourcePostIt.connectionsRight = sourcePostIt.connectionsRight || [];
        targetPostIt.connectionsLeft = targetPostIt.connectionsLeft || [];
        sourcePostIt.connectionsRight.push(targetPostIt.id);
        targetPostIt.connectionsLeft.push(sourcePostIt.id);
      }
    });
  }

  // Ajouter quelques connexions supplémentaires pour plus de réalisme
  postItsByQuestion.customer.forEach(customerPostIt => {
    if (Math.random() > 0.5) { // 50% de chance
      const randomProblemPostIt = randomChoice(postItsByQuestion.problem);
      customerPostIt.connectionsRight = customerPostIt.connectionsRight || [];
      randomProblemPostIt.connectionsLeft = randomProblemPostIt.connectionsLeft || [];
      if (!customerPostIt.connectionsRight.includes(randomProblemPostIt.id)) {
        customerPostIt.connectionsRight.push(randomProblemPostIt.id);
        randomProblemPostIt.connectionsLeft.push(customerPostIt.id);
      }
    }
  });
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

      // Petite pause pour éviter le throttling
      if (i + batchSize < items.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } catch (error) {
      console.error(`   ❌ Erreur lors de l'insertion du batch ${Math.floor(i / batchSize) + 1}:`, error);
      throw error;
    }
  }
}

// Fonction de validation et correction des données
function validateAndFixData(
  customerReferences: CustomerReference[],
  packagedOfferings: PackagedOffering[],
  apnDesignations: APNDesignation[]
): {
  customerReferences: CustomerReference[],
  packagedOfferings: PackagedOffering[],
  apnDesignations: APNDesignation[]
} {
  console.log('🔍 Validation et correction des données...');

  // Créer des maps pour une recherche rapide
  const customerRefMap = new Map(customerReferences.map(ref => [ref.id, ref]));
  const packagedOfferingMap = new Map(packagedOfferings.map(off => [off.id, off]));

  let fixedPackagedOfferings = 0;
  let fixedApnDesignations = 0;

  // Corriger les offres packagées
  const correctedPackagedOfferings = packagedOfferings.map(offering => {
    let needsFix = false;

    // Vérifier primaryCustomerReferenceId
    if (offering.primaryCustomerReferenceId && !customerRefMap.has(offering.primaryCustomerReferenceId)) {
      console.log(`   ⚠️  Correction offre ${offering.name}: primaryCustomerReferenceId invalide`);
      offering.primaryCustomerReferenceId = customerReferences[0].id;
      needsFix = true;
    }

    // Vérifier customerReferenceIds
    const validCustomerReferenceIds = offering.customerReferenceIds.filter(id => customerRefMap.has(id));
    if (validCustomerReferenceIds.length !== offering.customerReferenceIds.length) {
      console.log(`   ⚠️  Correction offre ${offering.name}: ${offering.customerReferenceIds.length - validCustomerReferenceIds.length} références invalides supprimées`);
      offering.customerReferenceIds = validCustomerReferenceIds;
      needsFix = true;
    }

    // S'assurer qu'il y a au moins une référence client
    if (offering.customerReferenceIds.length === 0) {
      const randomRefs = customerReferences.slice(0, 3);
      offering.customerReferenceIds = randomRefs.map(ref => ref.id);
      offering.primaryCustomerReferenceId = randomRefs[0].id;
      console.log(`   ⚠️  Correction offre ${offering.name}: ajout de références clients par défaut`);
      needsFix = true;
    }

    if (needsFix) fixedPackagedOfferings++;
    return offering;
  });

  // Corriger les désignations APN
  const correctedApnDesignations = apnDesignations.map(designation => {
    let needsFix = false;

    // Vérifier customerReferenceIds
    const validCustomerReferenceIds = designation.customerReferenceIds.filter(id => customerRefMap.has(id));
    if (validCustomerReferenceIds.length !== designation.customerReferenceIds.length) {
      console.log(`   ⚠️  Correction désignation ${designation.nom}: ${designation.customerReferenceIds.length - validCustomerReferenceIds.length} références invalides supprimées`);
      designation.customerReferenceIds = validCustomerReferenceIds;
      needsFix = true;
    }

    // S'assurer qu'il y a au moins une référence client
    if (designation.customerReferenceIds.length === 0) {
      const randomRefs = customerReferences.slice(0, 2);
      designation.customerReferenceIds = randomRefs.map(ref => ref.id);
      console.log(`   ⚠️  Correction désignation ${designation.nom}: ajout de références clients par défaut`);
      needsFix = true;
    }

    // Vérifier packagedOfferingId
    if (designation.packagedOfferingId && !packagedOfferingMap.has(designation.packagedOfferingId)) {
      console.log(`   ⚠️  Correction désignation ${designation.nom}: packagedOfferingId invalide supprimé`);
      designation.packagedOfferingId = undefined;
      needsFix = true;
    }

    if (needsFix) fixedApnDesignations++;
    return designation;
  });

  console.log(`   ✅ Corrections appliquées:`);
  console.log(`      • ${fixedPackagedOfferings} offres packagées corrigées`);
  console.log(`      • ${fixedApnDesignations} désignations APN corrigées`);

  return {
    customerReferences,
    packagedOfferings: correctedPackagedOfferings,
    apnDesignations: correctedApnDesignations
  };
}

// Fonction de validation finale
function validateDataIntegrity(
  customerReferences: CustomerReference[],
  packagedOfferings: PackagedOffering[],
  apnDesignations: APNDesignation[]
): boolean {
  console.log('🔍 Validation finale de l\'intégrité des données...');

  const customerRefIds = new Set(customerReferences.map(ref => ref.id));
  const packagedOfferingIds = new Set(packagedOfferings.map(off => off.id));

  let isValid = true;
  let totalErrors = 0;

  // Vérifier les offres packagées
  for (const offering of packagedOfferings) {
    // Vérifier primaryCustomerReferenceId
    if (offering.primaryCustomerReferenceId && !customerRefIds.has(offering.primaryCustomerReferenceId)) {
      console.log(`   ❌ Offre ${offering.name}: primaryCustomerReferenceId invalide: ${offering.primaryCustomerReferenceId}`);
      isValid = false;
      totalErrors++;
    }

    // Vérifier customerReferenceIds
    for (const refId of offering.customerReferenceIds) {
      if (!customerRefIds.has(refId)) {
        console.log(`   ❌ Offre ${offering.name}: customerReferenceId invalide: ${refId}`);
        isValid = false;
        totalErrors++;
      }
    }
  }

  // Vérifier les désignations APN
  for (const designation of apnDesignations) {
    // Vérifier customerReferenceIds
    for (const refId of designation.customerReferenceIds) {
      if (!customerRefIds.has(refId)) {
        console.log(`   ❌ Désignation ${designation.nom}: customerReferenceId invalide: ${refId}`);
        isValid = false;
        totalErrors++;
      }
    }

    // Vérifier packagedOfferingId
    if (designation.packagedOfferingId && !packagedOfferingIds.has(designation.packagedOfferingId)) {
      console.log(`   ❌ Désignation ${designation.nom}: packagedOfferingId invalide: ${designation.packagedOfferingId}`);
      isValid = false;
      totalErrors++;
    }
  }

  if (isValid) {
    console.log('   ✅ Toutes les données sont cohérentes !');
  } else {
    console.log(`   ❌ ${totalErrors} erreurs de cohérence détectées !`);
  }

  return isValid;
}

// Fonction principale
async function main(): Promise<void> {
  console.log('🚀 Génération du contenu de démonstration...\n');

  try {
    // Génération des données
    console.log('📊 Génération des données...');
    let customerReferences = generateCustomerReferences(113);
    console.log(`   ✅ ${customerReferences.length} références clients générées`);

    let packagedOfferings = generatePackagedOfferings(14, customerReferences);
    console.log(`   ✅ ${packagedOfferings.length} package offerings générés`);

    let apnDesignations = generateAPNDesignations(9, customerReferences, packagedOfferings);
    console.log(`   ✅ ${apnDesignations.length} APN designations générées`);

    let solutionMatrices = generateSolutionMatrices(customerReferences, packagedOfferings);
    console.log(`   ✅ ${solutionMatrices.length} matrices de solution générées`);

    // Génération des CVP et Working Backwards
    console.log('\n🎯 Génération des CVP et analyses Working Backwards...');
    const cvps = generateCVPs(packagedOfferings);
    console.log(`   ✅ ${cvps.length} CVP générées`);

    const workingBackwardsAnalyses = generateWorkingBackwardsAnalyses(cvps);
    console.log(`   ✅ ${workingBackwardsAnalyses.length} analyses Working Backwards générées`);

    const workingBackwardsPostIts = generateWorkingBackwardsPostIts(workingBackwardsAnalyses);
    console.log(`   ✅ ${workingBackwardsPostIts.length} post-its Working Backwards générés\n`);

    // Validation et correction des données
    const correctedData = validateAndFixData(customerReferences, packagedOfferings, apnDesignations);
    customerReferences = correctedData.customerReferences;
    packagedOfferings = correctedData.packagedOfferings;
    apnDesignations = correctedData.apnDesignations;

    // Validation finale
    console.log('');
    const isValid = validateDataIntegrity(customerReferences, packagedOfferings, apnDesignations);

    if (!isValid) {
      console.error('❌ Les données ne sont pas cohérentes après correction. Arrêt du script.');
      process.exit(1);
    }

    // Insertion dans DynamoDB
    console.log('\n💾 Insertion dans DynamoDB...');

    await batchInsert(TABLES.CUSTOMER_REFERENCES, customerReferences);
    await batchInsert(TABLES.PACKAGED_OFFERINGS, packagedOfferings);
    await batchInsert(TABLES.APN_DESIGNATIONS, apnDesignations);
    await batchInsert(TABLES.SOLUTION_MATRIX, solutionMatrices);
    await batchInsert(TABLES.CVP, cvps);
    await batchInsert(TABLES.WORKING_BACKWARDS_ANALYSIS, workingBackwardsAnalyses);
    await batchInsert(TABLES.WORKING_BACKWARDS_POSTITS, workingBackwardsPostIts);

    console.log('\n🎉 Génération terminée avec succès !');
    console.log('\n📈 Résumé:');
    console.log(`   • ${customerReferences.length} références clients`);
    console.log(`   • ${packagedOfferings.length} package offerings`);
    console.log(`   • ${apnDesignations.length} APN designations`);
    console.log(`   • ${solutionMatrices.length} matrices de solution`);
    console.log(`   • ${cvps.length} CVP (Customer Value Propositions)`);
    console.log(`   • ${workingBackwardsAnalyses.length} analyses Working Backwards`);
    console.log(`   • ${workingBackwardsPostIts.length} post-its Working Backwards`);
    console.log('\n🔗 Relations créées:');
    console.log(`   • Package offerings → Customer references: ${packagedOfferings.reduce((sum, po) => sum + po.customerReferenceIds.length, 0)} liens`);
    console.log(`   • APN designations → Customer references: ${apnDesignations.reduce((sum, apn) => sum + apn.customerReferenceIds.length, 0)} liens`);
    console.log(`   • APN designations → Package offerings: ${apnDesignations.filter(apn => apn.packagedOfferingId).length} liens`);
    console.log(`   • CVP → Package offerings: ${cvps.filter(cvp => cvp.packagedOfferingId).length} liens`);
    console.log(`   • Working Backwards analyses → CVP: ${workingBackwardsAnalyses.length} liens`);

    // Statistiques des Working Backwards
    const totalConnections = workingBackwardsPostIts.reduce((sum, postIt) =>
      sum + (postIt.connectionsRight?.length || 0) + (postIt.connectionsLeft?.length || 0), 0);
    const postItsByQuestion = workingBackwardsPostIts.reduce((acc, postIt) => {
      acc[postIt.question] = (acc[postIt.question] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('\n📝 Working Backwards détails:');
    console.log(`   • Post-its par question: Customer(${postItsByQuestion.customer || 0}), Problem(${postItsByQuestion.problem || 0}), Big Idea(${postItsByQuestion.big_idea || 0}), Validation(${postItsByQuestion.validation || 0}), Experience(${postItsByQuestion.experience || 0})`);
    console.log(`   • Connexions entre post-its: ${totalConnections / 2} connexions bidirectionnelles`);

    // Statistiques des matrices
    const totalMatrixCells = solutionMatrices.reduce((sum, matrix) =>
      sum + (matrix.verticals.length * matrix.horizontals.length), 0);
    const cellsWithCustomText = solutionMatrices.reduce((sum, matrix) =>
      sum + matrix.cells.flat().filter(cell => cell.content.customText).length, 0);
    const cellsWithLinkedReferences = solutionMatrices.reduce((sum, matrix) =>
      sum + matrix.cells.flat().filter(cell => cell.content.linkedReferences.length > 0).length, 0);
    const cellsWithLinkedOfferings = solutionMatrices.reduce((sum, matrix) =>
      sum + matrix.cells.flat().filter(cell => cell.content.linkedOfferings.length > 0).length, 0);

    console.log(`   • Matrices → Cellules totales: ${totalMatrixCells}`);
    console.log(`   • Matrices → Cellules avec texte personnalisé: ${cellsWithCustomText}`);
    console.log(`   • Matrices → Cellules avec références clients: ${cellsWithLinkedReferences}`);
    console.log(`   • Matrices → Cellules avec offres packagées: ${cellsWithLinkedOfferings}`);

    // Statistiques des roadmaps
    const matricesWithRoadmaps = solutionMatrices.filter(matrix => matrix.roadmap).length;
    const totalWorkstreams = solutionMatrices.reduce((sum, matrix) =>
      sum + (matrix.roadmap?.workstreams.length || 0), 0);
    const totalActivities = solutionMatrices.reduce((sum, matrix) =>
      sum + (matrix.roadmap?.workstreams.reduce((wsSum, ws) => wsSum + ws.activities.length, 0) || 0), 0);
    const totalMilestones = solutionMatrices.reduce((sum, matrix) =>
      sum + (matrix.roadmap?.workstreams.reduce((wsSum, ws) => wsSum + ws.milestones.length, 0) || 0), 0);

    console.log(`   • Matrices → Roadmaps générées: ${matricesWithRoadmaps}`);
    console.log(`   • Roadmaps → Chantiers totaux: ${totalWorkstreams}`);
    console.log(`   • Roadmaps → Activités totales: ${totalActivities}`);
    console.log(`   • Roadmaps → Jalons totaux: ${totalMilestones}`);

    console.log('\n✅ Toutes les données sont garanties cohérentes !');

  } catch (error) {
    console.error('❌ Erreur lors de la génération:', error);
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  main().catch(console.error);
}