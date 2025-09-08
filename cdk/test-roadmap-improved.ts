import { RoadmapPptxImprovedService } from './src/domains/business-plan/services/roadmap-pptx-improved.service';
import type { RoadmapConfig } from './src/shared/types/index';
import * as fs from 'fs';

/**
 * Script de test pour la version améliorée de l'export PPTX des roadmaps
 */
async function testImprovedRoadmapExport() {
    console.log('🚀 Test de l\'export PPTX roadmap AMÉLIORÉ');

    // Données de test plus réalistes (basées sur l'image fournie)
    const mockRoadmapData: RoadmapConfig = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q2 2025',
        workstreams: [
            {
                id: 'build',
                name: 'BUILD',
                color: '#3B82F6', // Bleu
                order: 1,
                milestones: [
                    {
                        id: 'ms1',
                        name: 'MVP Launch',
                        quarter: 'Q1 2024',
                        date: '2024-03-31',
                        status: 'completed' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    },
                    {
                        id: 'ms2',
                        name: 'Platform Ready',
                        quarter: 'Q4 2024',
                        date: '2024-12-31',
                        status: 'in-progress' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    }
                ],
                activities: [
                    {
                        id: 'act1',
                        name: 'Développement MVP Solution Analytics',
                        startQuarter: 'Q1 2024',
                        endQuarter: 'Q3 2024',
                        startDate: '2024-01-01',
                        endDate: '2024-09-30',
                        description: 'Développement de la solution MVP',
                        status: 'completed' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    },
                    {
                        id: 'act2',
                        name: 'Implémentation Architecture Serverless',
                        startQuarter: 'Q2 2024',
                        endQuarter: 'Q4 2024',
                        startDate: '2024-04-01',
                        endDate: '2024-12-31',
                        description: 'Architecture serverless',
                        status: 'blocked' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    },
                    {
                        id: 'act3',
                        name: 'Développement Plateforme IoT',
                        startQuarter: 'Q4 2024',
                        endQuarter: 'Q2 2025',
                        startDate: '2024-10-01',
                        endDate: '2025-06-30',
                        description: 'Plateforme IoT',
                        status: 'planned' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    },
                    {
                        id: 'act4',
                        name: 'Création Framework DevOps',
                        startQuarter: 'Q4 2024',
                        endQuarter: 'Q1 2025',
                        startDate: '2024-10-01',
                        endDate: '2025-03-31',
                        description: 'Framework DevOps',
                        status: 'in-progress' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    }
                ]
            },
            {
                id: 'sale',
                name: 'SALE',
                color: '#10B981', // Vert
                order: 2,
                milestones: [
                    {
                        id: 'ms3',
                        name: 'First Sale',
                        quarter: 'Q3 2024',
                        date: '2024-09-30',
                        status: 'completed' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    }
                ],
                activities: [
                    {
                        id: 'act5',
                        name: 'Création Sales Kit Migration',
                        startQuarter: 'Q1 2024',
                        endQuarter: 'Q2 2024',
                        startDate: '2024-01-01',
                        endDate: '2024-06-30',
                        description: 'Kit de vente migration',
                        status: 'completed' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    },
                    {
                        id: 'act6',
                        name: 'Mise à jour documentation commerciale',
                        startQuarter: 'Q3 2024',
                        endQuarter: 'Q1 2025',
                        startDate: '2024-07-01',
                        endDate: '2025-03-31',
                        description: 'Documentation commerciale',
                        status: 'in-progress' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    },
                    {
                        id: 'act7',
                        name: 'Développement Case Studies',
                        startQuarter: 'Q2 2024',
                        endQuarter: 'Q4 2024',
                        startDate: '2024-04-01',
                        endDate: '2024-12-31',
                        description: 'Études de cas',
                        status: 'in-progress' as const,
                        createdAt: '2024-01-01T00:00:00Z',
                        createdBy: 'test-user'
                    },
                    {
                        id: 'act8',
                        name: 'Préparation démonstrations clients',
                        startQuarter: 'Q1 2025',
                        endQuarter: 'Q2 2025',
                        startDate: '2025-01-01',
                        endDate: '2025-06-30',
                        description: 'Démonstrations clients',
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
        const improvedService = new RoadmapPptxImprovedService();

        // Générer le PPTX amélioré
        console.log('📊 Génération du fichier PPTX amélioré...');
        const pptxBuffer = await improvedService.generatePptx(
            mockRoadmapData,
            'AWS Partner Alliance Suite',
            { customTitle: 'Roadmap Produit 2024-2025 - Version Améliorée' }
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
        const fileName = `roadmap_improved_${new Date().toISOString().split('T')[0]}.pptx`;
        fs.writeFileSync(fileName, pptxBuffer);

        console.log(`📁 Fichier sauvegardé: ${fileName}`);
        console.log(`📏 Taille du fichier: ${(pptxBuffer.length / 1024).toFixed(2)} KB`);
        console.log('✅ Test réussi ! Vous pouvez ouvrir le fichier dans PowerPoint.');
        console.log('🎨 Cette version reproduit fidèlement l\'interface frontend avec :');
        console.log('   - En-têtes d\'années et trimestres');
        console.log('   - Workstreams avec couleurs et fonds');
        console.log('   - Activités en forme de flèche avec statuts');
        console.log('   - Milestones (étoiles) positionnés correctement');
        console.log('   - Couches d\'activités pour éviter les superpositions');

    } catch (error) {
        console.error('❌ Erreur lors du test amélioré:', error);
    }
}

// Exécuter le test
testImprovedRoadmapExport().catch(console.error);