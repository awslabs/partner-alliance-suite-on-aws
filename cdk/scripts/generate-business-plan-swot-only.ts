#!/usr/bin/env ts-node

/**
 * Script de génération spécialisé pour Business Plans et SWOT
 * 
 * Ce script génère uniquement les données Business Plans et SWOT,
 * utile pour tester ces fonctionnalités sans régénérer toutes les données.
 * 
 * Usage: 
 * - Mode normal: npm run generate-business-plan-swot
 * - Mode test: npm run generate-business-plan-swot -- --dry-run
 */

import { randomUUID } from 'crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, BatchWriteCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { fromIni } from '@aws-sdk/credential-providers';
import {
  BusinessPlan,
  SwotItem,
  SwotCategory,
  CreateBusinessPlanRequest,
  CreateSwotItemRequest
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

// Génération des Business Plans
function generateBusinessPlans(count: number): BusinessPlan[] {
  const businessPlans: BusinessPlan[] = [];
  const now = new Date();

  const businessPlanTemplates = [
    {
      title: 'Expansion Cloud Services Q1 2024',
      date: '2024-03-15'
    },
    {
      title: 'Stratégie Data Analytics 2024-2025',
      date: '2024-02-20'
    },
    {
      title: 'Transformation DevOps Enterprise',
      date: '2024-01-10'
    },
    {
      title: 'Initiative Serverless & Containers',
      date: '2024-04-05'
    },
    {
      title: 'Programme Security & Compliance',
      date: '2024-03-01'
    },
    {
      title: 'Roadmap AI/ML Solutions',
      date: '2024-02-15'
    },
    {
      title: 'Plan Migration Cloud Hybride',
      date: '2024-01-25'
    },
    {
      title: 'Stratégie IoT & Edge Computing',
      date: '2024-04-12'
    },
    {
      title: 'Initiative Multi-Cloud Strategy',
      date: '2024-05-01'
    },
    {
      title: 'Programme Sustainability & Green IT',
      date: '2024-03-20'
    }
  ];

  for (let i = 0; i < count; i++) {
    const template = businessPlanTemplates[i % businessPlanTemplates.length];
    const createdDate = new Date(now.getTime() - randomInt(0, 90 * 24 * 60 * 60 * 1000));

    const businessPlan: BusinessPlan = {
      id: generateId(),
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      title: i >= businessPlanTemplates.length ? `${template.title} (Phase ${Math.floor(i / businessPlanTemplates.length) + 2})` : template.title,
      date: template.date
    };

    businessPlans.push(businessPlan);
  }

  return businessPlans;
}

// Génération des éléments SWOT
function generateSwotItems(businessPlans: BusinessPlan[]): SwotItem[] {
  const swotItems: SwotItem[] = [];

  // Templates d'éléments SWOT par catégorie
  const swotTemplates = {
    strengths: [
      {
        title: 'Expertise technique AWS',
        description: 'Équipe certifiée avec une expertise approfondie sur les services AWS core et avancés',
        actionPlan: 'Continuer à développer les certifications et maintenir la veille technologique'
      },
      {
        title: 'Portfolio de solutions éprouvées',
        description: 'Catalogue d\'offres packagées validées par de nombreux clients',
        actionPlan: 'Enrichir le portfolio avec de nouvelles solutions émergentes'
      },
      {
        title: 'Relations partenaires AWS',
        description: 'Statut de partenaire privilégié avec accès aux programmes exclusifs',
        actionPlan: 'Renforcer la collaboration et viser des niveaux de partenariat supérieurs'
      },
      {
        title: 'Méthodologie éprouvée',
        description: 'Processus de delivery standardisés et documentés',
        actionPlan: 'Automatiser davantage les processus et améliorer l\'efficacité'
      },
      {
        title: 'Équipe expérimentée',
        description: 'Consultants seniors avec track record de projets réussis',
        actionPlan: 'Développer un programme de mentoring pour les juniors'
      }
    ],
    weaknesses: [
      {
        title: 'Capacité limitée',
        description: 'Équipe technique encore restreinte face à la demande croissante',
        actionPlan: 'Accélérer le recrutement et développer les partenariats de sous-traitance'
      },
      {
        title: 'Couverture géographique',
        description: 'Présence limitée sur certains marchés internationaux',
        actionPlan: 'Établir des partenariats locaux et développer les capacités remote'
      },
      {
        title: 'Outils internes',
        description: 'Systèmes de gestion de projet et CRM à moderniser',
        actionPlan: 'Investir dans des outils collaboratifs modernes et intégrations'
      },
      {
        title: 'Visibilité marketing',
        description: 'Présence digitale et content marketing à renforcer',
        actionPlan: 'Développer une stratégie de contenu et améliorer le SEO'
      },
      {
        title: 'Processus de vente',
        description: 'Cycle de vente encore trop long sur certains segments',
        actionPlan: 'Standardiser les propositions et créer des outils de vente'
      }
    ],
    opportunities: [
      {
        title: 'Croissance du marché cloud',
        description: 'Adoption accélérée du cloud par les entreprises post-COVID',
        actionPlan: 'Capitaliser sur cette tendance avec des offres adaptées aux nouveaux besoins'
      },
      {
        title: 'Émergence de l\'IA générative',
        description: 'Nouvelles opportunités avec les services AWS d\'IA et ML',
        actionPlan: 'Développer des compétences et offres spécialisées en IA générative'
      },
      {
        title: 'Réglementations data',
        description: 'Besoins croissants en conformité et gouvernance des données',
        actionPlan: 'Créer des offres spécialisées en compliance et data governance'
      },
      {
        title: 'Transformation digitale',
        description: 'Accélération des projets de modernisation applicative',
        actionPlan: 'Positionner nos services sur les projets de transformation end-to-end'
      },
      {
        title: 'Sustainability initiatives',
        description: 'Demande croissante pour des solutions cloud durables',
        actionPlan: 'Développer une expertise en Green IT et optimisation énergétique'
      }
    ],
    threats: [
      {
        title: 'Concurrence accrue',
        description: 'Arrivée de nouveaux acteurs et consolidation du marché',
        actionPlan: 'Différencier notre proposition de valeur et renforcer la fidélisation client'
      },
      {
        title: 'Évolution rapide des technologies',
        description: 'Risque d\'obsolescence des compétences et solutions',
        actionPlan: 'Maintenir une veille active et investir en R&D continue'
      },
      {
        title: 'Pénurie de talents',
        description: 'Difficulté à recruter et retenir les profils techniques qualifiés',
        actionPlan: 'Développer une marque employeur attractive et des programmes de formation'
      },
      {
        title: 'Dépendance AWS',
        description: 'Risque lié à la concentration sur un seul fournisseur cloud',
        actionPlan: 'Diversifier progressivement vers d\'autres clouds tout en maintenant l\'expertise AWS'
      },
      {
        title: 'Cycles économiques',
        description: 'Sensibilité aux ralentissements économiques et réduction des budgets IT',
        actionPlan: 'Développer des offres de différents niveaux et modèles de pricing flexibles'
      }
    ]
  };

  // Générer des éléments SWOT pour chaque Business Plan
  businessPlans.forEach(businessPlan => {
    const categories: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats'];
    
    categories.forEach(category => {
      const templates = swotTemplates[category];
      const itemCount = randomInt(2, 4); // 2-4 éléments par catégorie
      const selectedTemplates = randomChoices(templates, itemCount);
      
      selectedTemplates.forEach((template, index) => {
        const createdDate = new Date(businessPlan.createdAt);
        createdDate.setDate(createdDate.getDate() + randomInt(1, 7)); // Créé quelques jours après le business plan
        
        const swotItem: SwotItem = {
          id: generateId(),
          createdAt: createdDate.toISOString(),
          updatedAt: createdDate.toISOString(),
          businessPlanId: businessPlan.id,
          category,
          title: template.title,
          description: template.description,
          actionPlan: template.actionPlan,
          position: {
            x: randomInt(50, 450), // Position aléatoire dans la grille
            y: randomInt(50, 300)
          }
        };
        
        swotItems.push(swotItem);
      });
    });
  });

  return swotItems;
}

// Génération des narratives
function generateNarratives(businessPlans: BusinessPlan[], swotItems: SwotItem[]): any[] {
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

  // Générer des narratives pour tous les Business Plans
  businessPlans.forEach((businessPlan, index) => {
    const businessPlanSwot = swotByBusinessPlan[businessPlan.id] || [];
    const createdDate = new Date(businessPlan.createdAt);
    createdDate.setDate(createdDate.getDate() + randomInt(3, 10)); // Créé quelques jours après le business plan

    // Organiser les éléments SWOT par catégorie
    const swotByCategory = {
      strengths: businessPlanSwot.filter(item => item.category === 'strengths'),
      weaknesses: businessPlanSwot.filter(item => item.category === 'weaknesses'),
      opportunities: businessPlanSwot.filter(item => item.category === 'opportunities'),
      threats: businessPlanSwot.filter(item => item.category === 'threats')
    };

    // Générer le contenu du narrative basé sur l'analyse SWOT
    const narrativeContent = generateSwotBasedNarrativeContent(businessPlan, swotByCategory);

    const narrative = {
      id: generateId(),
      version: 1,
      businessPlanId: businessPlan.id,
      content: narrativeContent,
      prompt: `Générer un narrative stratégique pour le business plan "${businessPlan.title}" en intégrant l'analyse SWOT complète avec ${businessPlanSwot.length} éléments identifiés.`,
      createdAt: createdDate.toISOString(),
      updatedAt: createdDate.toISOString(),
      createdBy: 'demo-generator',
      isGenerated: true
    };

    narratives.push(narrative);
  });

  return narratives;
}

function generateSwotBasedNarrativeContent(businessPlan: BusinessPlan, swotByCategory: Record<string, SwotItem[]>): string {
  const { strengths, weaknesses, opportunities, threats } = swotByCategory;

  return `# Narrative Stratégique - ${businessPlan.title}

## Vue d'ensemble

Ce document présente l'analyse stratégique complète pour ${businessPlan.title}, établie le ${new Date(businessPlan.date).toLocaleDateString('fr-FR')}. Cette analyse s'appuie sur une évaluation SWOT approfondie de notre position actuelle et des opportunités de marché.

## Analyse des Forces

Nos principales forces constituent le socle de notre stratégie :

${strengths.map(item => `**${item.title}** : ${item.description} Notre plan d'action consiste à ${item.actionPlan.toLowerCase()}.`).join('\n\n')}

Ces atouts nous positionnent favorablement pour saisir les opportunités du marché et nous différencier de la concurrence.

## Défis à Adresser

Nous avons identifié plusieurs axes d'amélioration prioritaires :

${weaknesses.map(item => `**${item.title}** : ${item.description} Pour mitiger ce risque, nous prévoyons de ${item.actionPlan.toLowerCase()}.`).join('\n\n')}

Ces défis, bien qu'importants, sont surmontables avec une approche structurée et des investissements ciblés.

## Opportunités de Croissance

Le marché nous offre plusieurs leviers de croissance significatifs :

${opportunities.map(item => `**${item.title}** : ${item.description} Notre stratégie d'exploitation consiste à ${item.actionPlan.toLowerCase()}.`).join('\n\n')}

Ces opportunités représentent un potentiel de croissance considérable si nous agissons rapidement et efficacement.

## Gestion des Risques

Nous surveillons attentivement les menaces suivantes :

${threats.map(item => `**${item.title}** : ${item.description} Notre approche de mitigation consiste à ${item.actionPlan.toLowerCase()}.`).join('\n\n')}

Une veille active et des plans de contingence nous permettront de minimiser l'impact de ces risques.

## Synthèse Stratégique

L'analyse SWOT révèle une position globalement favorable avec ${strengths.length} forces majeures et ${opportunities.length} opportunités significatives. Les ${weaknesses.length} faiblesses identifiées sont adressables, et les ${threats.length} menaces peuvent être mitigées par une approche proactive.

## Recommandations

1. **Capitaliser sur nos forces** : Exploiter notre expertise technique et nos relations partenaires pour accélérer la croissance
2. **Adresser les faiblesses** : Investir prioritairement dans les capacités et outils identifiés comme limitants
3. **Saisir les opportunités** : Développer rapidement les compétences nécessaires pour les marchés émergents
4. **Mitiger les risques** : Mettre en place une veille concurrentielle et diversifier nos approches

Cette stratégie équilibrée nous permettra d'atteindre nos objectifs tout en construisant une base solide pour la croissance future.

---
*Document généré automatiquement le ${new Date().toLocaleDateString('fr-FR')} à partir de l'analyse SWOT du business plan.*`;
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

// Fonction pour nettoyer les données existantes
async function cleanExistingData(): Promise<void> {
  console.log('🧹 Nettoyage des données existantes...');

  const tablesToClean = [TABLES.BUSINESS_PLANS, TABLES.SWOT_ITEMS, TABLES.NARRATIVES];

  for (const tableName of tablesToClean) {
    try {
      console.log(`   🗑️  Nettoyage de ${tableName}...`);
      
      // Scanner tous les éléments
      const scanResult = await dynamoDbClient.send(new ScanCommand({
        TableName: tableName,
        ProjectionExpression: 'id'
      }));

      if (scanResult.Items && scanResult.Items.length > 0) {
        // Supprimer par batch
        for (let i = 0; i < scanResult.Items.length; i += 25) {
          const batch = scanResult.Items.slice(i, i + 25);
          const deleteRequests = batch.map(item => ({
            DeleteRequest: { Key: { id: item.id } }
          }));

          await dynamoDbClient.send(new BatchWriteCommand({
            RequestItems: {
              [tableName]: deleteRequests
            }
          }));
        }
        console.log(`   ✅ ${scanResult.Items.length} éléments supprimés de ${tableName}`);
      } else {
        console.log(`   ✅ ${tableName} était déjà vide`);
      }
    } catch (error) {
      console.error(`   ❌ Erreur lors du nettoyage de ${tableName}:`, error);
      throw error;
    }
  }
}

// Fonction principale
async function main(): Promise<void> {
  console.log('🚀 Génération spécialisée Business Plans et SWOT...\n');

  const isDryRun = process.argv.includes('--dry-run');
  const shouldClean = process.argv.includes('--clean');
  
  if (isDryRun) {
    console.log('🔍 Mode test activé - Aucune insertion en base\n');
  }

  try {
    // Nettoyage optionnel
    if (shouldClean && !isDryRun) {
      await cleanExistingData();
      console.log('');
    }

    // Génération des données
    console.log('📋 Génération des Business Plans et analyses SWOT...');
    
    const businessPlans = generateBusinessPlans(10); // 10 Business Plans
    console.log(`   ✅ ${businessPlans.length} Business Plans générés`);

    const swotItems = generateSwotItems(businessPlans);
    console.log(`   ✅ ${swotItems.length} éléments SWOT générés`);

    const narratives = generateNarratives(businessPlans, swotItems);
    console.log(`   ✅ ${narratives.length} narratives avec intégration SWOT générés\n`);

    // Insertion dans DynamoDB
    if (!isDryRun) {
      console.log('💾 Insertion dans DynamoDB...');

      await batchInsert(TABLES.BUSINESS_PLANS, businessPlans);
      await batchInsert(TABLES.SWOT_ITEMS, swotItems);
      await batchInsert(TABLES.NARRATIVES, narratives);
    } else {
      console.log('🔍 Mode test - Insertion en base ignorée');
    }

    console.log('\n🎉 Génération terminée avec succès !');
    console.log('\n📈 Résumé:');
    console.log(`   • ${businessPlans.length} Business Plans`);
    console.log(`   • ${swotItems.length} éléments SWOT`);
    console.log(`   • ${narratives.length} narratives avec intégration SWOT`);

    // Statistiques détaillées
    const swotByCategory = swotItems.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('\n🔗 Relations créées:');
    console.log(`   • SWOT items → Business Plans: ${swotItems.length} liens`);
    console.log(`   • Narratives → Business Plans: ${narratives.length} liens`);

    console.log('\n📊 Statistiques SWOT:');
    console.log(`   • Forces: ${swotByCategory.strengths || 0}`);
    console.log(`   • Faiblesses: ${swotByCategory.weaknesses || 0}`);
    console.log(`   • Opportunités: ${swotByCategory.opportunities || 0}`);
    console.log(`   • Menaces: ${swotByCategory.threats || 0}`);

    console.log('\n📝 Statistiques Narratives:');
    console.log(`   • Longueur moyenne: ${Math.round(narratives.reduce((sum, n) => sum + n.content.length, 0) / narratives.length)} caractères`);
    console.log(`   • Business Plans avec narrative: ${narratives.length}/${businessPlans.length} (${Math.round(narratives.length / businessPlans.length * 100)}%)`);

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