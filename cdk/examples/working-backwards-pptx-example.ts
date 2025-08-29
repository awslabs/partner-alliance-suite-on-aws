#!/usr/bin/env ts-node

/**
 * Exemple d'utilisation de la librairie PPTX Working Backwards
 * 
 * Ce script démontre comment utiliser le service WorkingBackwardsPptxService
 * pour générer des présentations PowerPoint à partir de données Working Backwards.
 * 
 * Usage:
 *   npx ts-node examples/working-backwards-pptx-example.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import { WorkingBackwardsPptxService } from '../src/domains/cvp/services/working-backwards-pptx.service';
import type { 
  WorkingBackwardsAnalysis, 
  WorkingBackwardsPostIt 
} from '../src/shared/types/index';
import type { WorkingBackwardsExportOptions } from '../src/domains/cvp/types/working-backwards-export.types';

async function main() {
  console.log('🚀 Démarrage de l\'exemple Working Backwards PPTX...\n');

  // Données d'exemple pour l'analyse Working Backwards
  const analysisData: WorkingBackwardsAnalysis = {
    id: 'example-analysis-001',
    cvpId: 'example-cvp-001',
    title: 'Plateforme de Commerce Électronique Next-Gen',
    description: 'Analyse Working Backwards pour une nouvelle plateforme e-commerce utilisant AWS',
    currentStep: 'experience',
    status: 'draft',
    createdAt: '2024-01-15T09:00:00Z',
    updatedAt: '2024-01-15T16:30:00Z',
    createdBy: 'product-manager@example.com'
  };

  // Post-its d'exemple pour chaque question Working Backwards
  const postItsData: WorkingBackwardsPostIt[] = [
    // Question 1: Qui est le client?
    {
      id: 'postit-customer-001',
      analysisId: 'example-analysis-001',
      question: 'customer',
      content: 'PME et startups cherchant à digitaliser leurs ventes',
      votes: 8,
      position: { x: 120, y: 180 },
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-15T10:00:00Z',
      createdBy: 'product-manager@example.com'
    },
    {
      id: 'postit-customer-002',
      analysisId: 'example-analysis-001',
      question: 'customer',
      content: 'Entreprises sans équipe technique dédiée',
      votes: 6,
      position: { x: 120, y: 240 },
      createdAt: '2024-01-15T10:05:00Z',
      updatedAt: '2024-01-15T10:05:00Z',
      createdBy: 'ux-designer@example.com'
    },
    {
      id: 'postit-customer-003',
      analysisId: 'example-analysis-001',
      question: 'customer',
      content: 'Budget limité pour les solutions sur mesure',
      votes: 5,
      position: { x: 120, y: 300 },
      createdAt: '2024-01-15T10:10:00Z',
      updatedAt: '2024-01-15T10:10:00Z',
      createdBy: 'business-analyst@example.com'
    },

    // Question 2: Quel est le problème/opportunité?
    {
      id: 'postit-problem-001',
      analysisId: 'example-analysis-001',
      question: 'problem',
      content: 'Solutions e-commerce actuelles trop complexes et coûteuses',
      votes: 9,
      position: { x: 320, y: 180 },
      createdAt: '2024-01-15T10:15:00Z',
      updatedAt: '2024-01-15T10:15:00Z',
      createdBy: 'product-manager@example.com'
    },
    {
      id: 'postit-problem-002',
      analysisId: 'example-analysis-001',
      question: 'problem',
      content: 'Temps de mise en marché trop long (6+ mois)',
      votes: 7,
      position: { x: 320, y: 240 },
      createdAt: '2024-01-15T10:20:00Z',
      updatedAt: '2024-01-15T10:20:00Z',
      createdBy: 'tech-lead@example.com'
    },
    {
      id: 'postit-problem-003',
      analysisId: 'example-analysis-001',
      question: 'problem',
      content: 'Manque de scalabilité des solutions existantes',
      votes: 6,
      position: { x: 320, y: 300 },
      createdAt: '2024-01-15T10:25:00Z',
      updatedAt: '2024-01-15T10:25:00Z',
      createdBy: 'architect@example.com'
    },

    // Question 3: Quelle est la grande idée?
    {
      id: 'postit-idea-001',
      analysisId: 'example-analysis-001',
      question: 'big_idea',
      content: 'Plateforme e-commerce serverless avec déploiement en 1-clic',
      votes: 10,
      position: { x: 520, y: 180 },
      createdAt: '2024-01-15T10:30:00Z',
      updatedAt: '2024-01-15T10:30:00Z',
      createdBy: 'product-manager@example.com'
    },
    {
      id: 'postit-idea-002',
      analysisId: 'example-analysis-001',
      question: 'big_idea',
      content: 'Templates pré-configurés par secteur d\'activité',
      votes: 8,
      position: { x: 520, y: 240 },
      createdAt: '2024-01-15T10:35:00Z',
      updatedAt: '2024-01-15T10:35:00Z',
      createdBy: 'ux-designer@example.com'
    },
    {
      id: 'postit-idea-003',
      analysisId: 'example-analysis-001',
      question: 'big_idea',
      content: 'Intégration native avec les services AWS (Lambda, DynamoDB, S3)',
      votes: 7,
      position: { x: 520, y: 300 },
      createdAt: '2024-01-15T10:40:00Z',
      updatedAt: '2024-01-15T10:40:00Z',
      createdBy: 'architect@example.com'
    },

    // Question 4: Comment sait-on ce que veut le client?
    {
      id: 'postit-validation-001',
      analysisId: 'example-analysis-001',
      question: 'validation',
      content: 'Interviews avec 50+ PME sur leurs besoins e-commerce',
      votes: 6,
      position: { x: 720, y: 180 },
      createdAt: '2024-01-15T10:45:00Z',
      updatedAt: '2024-01-15T10:45:00Z',
      createdBy: 'business-analyst@example.com'
    },
    {
      id: 'postit-validation-002',
      analysisId: 'example-analysis-001',
      question: 'validation',
      content: 'Prototype testé avec 10 clients pilotes',
      votes: 8,
      position: { x: 720, y: 240 },
      createdAt: '2024-01-15T10:50:00Z',
      updatedAt: '2024-01-15T10:50:00Z',
      createdBy: 'product-manager@example.com'
    },
    {
      id: 'postit-validation-003',
      analysisId: 'example-analysis-001',
      question: 'validation',
      content: 'Analyse concurrentielle et benchmarking',
      votes: 4,
      position: { x: 720, y: 300 },
      createdAt: '2024-01-15T10:55:00Z',
      updatedAt: '2024-01-15T10:55:00Z',
      createdBy: 'market-researcher@example.com'
    },

    // Question 5: À quoi ressemble l'expérience client?
    {
      id: 'postit-experience-001',
      analysisId: 'example-analysis-001',
      question: 'experience',
      content: 'Onboarding en 15 minutes avec assistant IA',
      votes: 9,
      position: { x: 920, y: 180 },
      createdAt: '2024-01-15T11:00:00Z',
      updatedAt: '2024-01-15T11:00:00Z',
      createdBy: 'ux-designer@example.com'
    },
    {
      id: 'postit-experience-002',
      analysisId: 'example-analysis-001',
      question: 'experience',
      content: 'Dashboard unifié pour gestion commandes/stock/analytics',
      votes: 7,
      position: { x: 920, y: 240 },
      createdAt: '2024-01-15T11:05:00Z',
      updatedAt: '2024-01-15T11:05:00Z',
      createdBy: 'product-manager@example.com'
    },
    {
      id: 'postit-experience-003',
      analysisId: 'example-analysis-001',
      question: 'experience',
      content: 'Support 24/7 avec chatbot et escalade humaine',
      votes: 5,
      position: { x: 920, y: 300 },
      createdAt: '2024-01-15T11:10:00Z',
      updatedAt: '2024-01-15T11:10:00Z',
      createdBy: 'support-manager@example.com'
    }
  ];

  // Options d'export
  const exportOptions: WorkingBackwardsExportOptions = {
    customTitle: 'Working Backwards Analysis - Plateforme E-commerce Next-Gen',
    includeVotes: true,
    includeConnections: false
  };

  try {
    console.log('📊 Génération du fichier PPTX...');
    console.log(`   - Analyse: ${analysisData.title}`);
    console.log(`   - Post-its: ${postItsData.length} éléments`);
    console.log(`   - Questions couvertes: ${new Set(postItsData.map(p => p.question)).size}/5`);
    console.log('');

    // Créer le service et générer le PPTX
    const pptxService = new WorkingBackwardsPptxService();
    const pptxBuffer = await pptxService.generatePptx(analysisData, postItsData, exportOptions);

    // Sauvegarder le fichier
    const outputDir = path.join(__dirname, '../output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
    const filename = `Working_Backwards_Example_${timestamp}.pptx`;
    const outputPath = path.join(outputDir, filename);

    fs.writeFileSync(outputPath, pptxBuffer);

    console.log('✅ Fichier PPTX généré avec succès !');
    console.log(`   - Taille: ${(pptxBuffer.length / 1024).toFixed(2)} KB`);
    console.log(`   - Chemin: ${outputPath}`);
    console.log('');

    // Statistiques sur le contenu
    const questionStats = postItsData.reduce((acc, postIt) => {
      acc[postIt.question] = (acc[postIt.question] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const totalVotes = postItsData.reduce((sum, postIt) => sum + postIt.votes, 0);
    const avgVotes = totalVotes / postItsData.length;

    console.log('📈 Statistiques du contenu:');
    console.log(`   - Total des votes: ${totalVotes}`);
    console.log(`   - Moyenne des votes: ${avgVotes.toFixed(1)}`);
    console.log(`   - Répartition par question:`);
    
    Object.entries(questionStats).forEach(([question, count]) => {
      const questionLabel = {
        'customer': 'Qui est le client?',
        'problem': 'Quel est le problème?',
        'big_idea': 'Quelle est la grande idée?',
        'validation': 'Comment sait-on ce que veut le client?',
        'experience': 'À quoi ressemble l\'expérience client?'
      }[question] || question;
      
      console.log(`     • ${questionLabel}: ${count} post-its`);
    });

    console.log('');
    console.log('🎯 Le fichier PPTX contient:');
    console.log('   - Titre de l\'analyse avec métadonnées');
    console.log('   - 5 colonnes pour les questions Working Backwards');
    console.log('   - Post-its triés par nombre de votes');
    console.log('   - Couleurs distinctes par colonne');
    console.log('   - Format compatible PowerPoint/LibreOffice');
    console.log('');
    console.log('💡 Vous pouvez maintenant ouvrir le fichier dans PowerPoint pour:');
    console.log('   - Personnaliser le design et les couleurs');
    console.log('   - Ajouter des graphiques et diagrammes');
    console.log('   - Créer des slides supplémentaires');
    console.log('   - Exporter en PDF pour partage');

  } catch (error) {
    console.error('❌ Erreur lors de la génération:', error);
    process.exit(1);
  }
}

// Exécuter l'exemple si le script est appelé directement
if (require.main === module) {
  main().catch(console.error);
}

export { main as runWorkingBackwardsPptxExample };