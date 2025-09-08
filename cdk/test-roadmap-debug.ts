import { RoadmapPptxImprovedService } from './src/domains/business-plan/services/roadmap-pptx-improved.service';
import type { RoadmapConfig } from './src/shared/types/index';
import * as fs from 'fs';

/**
 * Script de debug pour identifier les problèmes d'ouverture PPTX
 */
async function debugRoadmapExport() {
    console.log('🔍 Debug de l\'export PPTX roadmap');

    // Données de test minimales pour isoler le problème
    const minimalRoadmapData: RoadmapConfig = {
        startQuarter: 'Q1 2024',
        endQuarter: 'Q2 2024', // Seulement 2 trimestres pour simplifier
        workstreams: [
            {
                id: 'test1',
                name: 'Test Workstream',
                color: '#3B82F6',
                order: 1,
                milestones: [], // Pas de milestones pour commencer
                activities: [
                    {
                        id: 'act1',
                        name: 'Test Activity',
                        startQuarter: 'Q1 2024',
                        endQuarter: 'Q1 2024',
                        startDate: '2024-01-01',
                        endDate: '2024-03-31',
                        description: 'Test',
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
        const service = new RoadmapPptxImprovedService();

        console.log('📊 Génération du fichier PPTX minimal...');
        const pptxBuffer = await service.generatePptx(
            minimalRoadmapData,
            'Test Debug',
            { customTitle: 'Debug Test' }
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
        const fileName = `roadmap_debug_${new Date().toISOString().split('T')[0]}.pptx`;
        fs.writeFileSync(fileName, pptxBuffer);

        console.log(`📁 Fichier debug sauvegardé: ${fileName}`);
        console.log(`📏 Taille du fichier: ${(pptxBuffer.length / 1024).toFixed(2)} KB`);
        console.log('🔍 Testez l\'ouverture de ce fichier minimal dans PowerPoint');

    } catch (error) {
        console.error('❌ Erreur lors du debug:', error);
    }
}

// Exécuter le debug
debugRoadmapExport().catch(console.error);