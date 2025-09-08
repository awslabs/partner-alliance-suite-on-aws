import { RoadmapPptxImprovedService } from './src/domains/business-plan/services/roadmap-pptx-improved.service';
import type { RoadmapConfig } from './src/shared/types/index';
import * as fs from 'fs';

/**
 * Script de test pour l'export PPTX des roadmaps
 */
async function testRoadmapExport() {
  console.log('🚀 Test de l\'export PPTX roadmap');

  // Données de test
  const mockRoadmapData: RoadmapConfig = {
    startQuarter: 'Q1 2024',
    endQuarter: 'Q4 2024',
    workstreams: [
      {
        id: 'ws1',
        name: 'Infrastructure & Platform',
        color: '#2196F3',
        order: 1,
        milestones: [],
        activities: [
          {
            id: 'act1',
            name: 'AWS Environment Setup',
            startQuarter: 'Q1 2024',
            endQuarter: 'Q2 2024',
            startDate: '2024-01-01',
            endDate: '2024-06-30',
            description: 'Initial AWS infrastructure setup',
            status: 'completed' as const,
            createdAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user'
          },
          {
            id: 'act2',
            name: 'Security Implementation',
            startQuarter: 'Q3 2024',
            endQuarter: 'Q4 2024',
            startDate: '2024-07-01',
            endDate: '2024-12-31',
            description: 'Security measures and compliance',
            status: 'in-progress' as const,
            createdAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user'
          }
        ]
      },
      {
        id: 'ws2',
        name: 'Application Development',
        color: '#4CAF50',
        order: 2,
        milestones: [],
        activities: [
          {
            id: 'act3',
            name: 'Frontend Development',
            startQuarter: 'Q2 2024',
            endQuarter: 'Q3 2024',
            startDate: '2024-04-01',
            endDate: '2024-09-30',
            description: 'SvelteKit frontend development',
            status: 'in-progress' as const,
            createdAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user'
          },
          {
            id: 'act4',
            name: 'Backend APIs',
            startQuarter: 'Q1 2024',
            endQuarter: 'Q4 2024',
            startDate: '2024-01-01',
            endDate: '2024-12-31',
            description: 'AWS Lambda backend development',
            status: 'in-progress' as const,
            createdAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user'
          }
        ]
      },
      {
        id: 'ws3',
        name: 'Testing & Deployment',
        color: '#FF9800',
        order: 3,
        milestones: [],
        activities: [
          {
            id: 'act5',
            name: 'Automated Testing',
            startQuarter: 'Q3 2024',
            endQuarter: 'Q4 2024',
            startDate: '2024-07-01',
            endDate: '2024-12-31',
            description: 'Unit and integration testing',
            status: 'planned' as const,
            createdAt: '2024-01-01T00:00:00Z',
            createdBy: 'test-user'
          }
        ]
      }
    ],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'test-user'
  };

  try {
    // Créer le service amélioré
    const roadmapPptxService = new RoadmapPptxImprovedService();

    // Générer le PPTX
    console.log('📊 Génération du fichier PPTX...');
    const pptxBuffer = await roadmapPptxService.generatePptx(
      mockRoadmapData,
      'AWS Partner Alliance Suite',
      { customTitle: 'Roadmap de Développement 2024' }
    );

    // Vérifier la signature ZIP
    const signature = pptxBuffer.subarray(0, 4);
    const signatureHex = signature.toString('hex');
    console.log(`🔍 Signature du fichier: ${signatureHex}`);
    
    if (signatureHex === '504b0304') {
      console.log('✅ Signature ZIP valide');
    } else {
      console.log('❌ Signature ZIP invalide');
      return;
    }

    // Sauvegarder le fichier
    const fileName = `roadmap_test_${new Date().toISOString().split('T')[0]}.pptx`;
    fs.writeFileSync(fileName, pptxBuffer);

    console.log(`📁 Fichier sauvegardé: ${fileName}`);
    console.log(`📏 Taille du fichier: ${(pptxBuffer.length / 1024).toFixed(2)} KB`);
    console.log('✅ Test réussi ! Vous pouvez ouvrir le fichier dans PowerPoint.');

  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
}

// Exécuter le test
testRoadmapExport().catch(console.error);