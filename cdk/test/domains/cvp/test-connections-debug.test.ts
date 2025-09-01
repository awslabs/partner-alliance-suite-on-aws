import { WorkingBackwardsPptxService } from '../../../src/domains/cvp/services/working-backwards-pptx.service';
import type { WorkingBackwardsAnalysis, WorkingBackwardsPostIt } from '../../../src/shared/types/index';

describe('Connections Debug Test', () => {
  let service: WorkingBackwardsPptxService;

  beforeEach(() => {
    service = new WorkingBackwardsPptxService();
  });

  it('should generate PPTX with connections and show debug logs', async () => {
    console.log('🧪 Test de génération PPTX avec connexions');

    const analysisData: WorkingBackwardsAnalysis = {
      id: 'test-analysis-123',
      title: 'Test Analysis with Connections',
      description: 'Test to verify connections in PPTX export',
      cvpId: 'test-cvp-123',
      currentStep: 'customer',
      status: 'draft',
      createdAt: '2024-01-01T10:00:00Z',
      updatedAt: '2024-01-01T10:00:00Z'
    };

    const postItsData: WorkingBackwardsPostIt[] = [
      {
        id: 'postit-1',
        content: 'Source Post-it (Customer)',
        question: 'customer',
        votes: 5,
        position: { x: 100, y: 100 },
        connectionsRight: ['postit-2'], // Connexion vers postit-2
        connectionsLeft: [],
        analysisId: 'test-analysis-123',
        createdAt: '2024-01-01T10:00:00Z',
        updatedAt: '2024-01-01T10:00:00Z'
      },
      {
        id: 'postit-2',
        content: 'Target Post-it (Problem)',
        question: 'problem',
        votes: 3,
        position: { x: 300, y: 150 },
        connectionsRight: [],
        connectionsLeft: ['postit-1'], // Connexion depuis postit-1
        analysisId: 'test-analysis-123',
        createdAt: '2024-01-01T10:00:00Z',
        updatedAt: '2024-01-01T10:00:00Z'
      },
      {
        id: 'postit-3',
        content: 'Isolated Post-it (Big Idea)',
        question: 'big_idea',
        votes: 2,
        position: { x: 500, y: 200 },
        connectionsRight: [],
        connectionsLeft: [],
        analysisId: 'test-analysis-123',
        createdAt: '2024-01-01T10:00:00Z',
        updatedAt: '2024-01-01T10:00:00Z'
      }
    ];

    const options = {
      customTitle: 'Test Export with Connections',
      includeConnections: true,
      includeVotes: true
    };

    console.log('📊 Données de test:');
    console.log(`- ${postItsData.length} post-its`);
    console.log(`- Post-it 1 connectionsRight: ${JSON.stringify(postItsData[0].connectionsRight)}`);
    console.log(`- Post-it 2 connectionsLeft: ${JSON.stringify(postItsData[1].connectionsLeft)}`);

    // Générer le PPTX
    const pptxBuffer = await service.generatePptx(analysisData, postItsData, options);

    // Vérifications
    expect(pptxBuffer).toBeDefined();
    expect(pptxBuffer.length).toBeGreaterThan(0);
    
    console.log(`✅ PPTX généré avec succès: ${pptxBuffer.length} bytes`);
    console.log('🔗 Vérifiez les logs ci-dessus pour les détails des connexions');
  });
});