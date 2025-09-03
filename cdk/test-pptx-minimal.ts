import { SwotPptxService } from './src/domains/business-plan/services/swot-pptx.service';
import * as fs from 'fs';

async function testMinimalPptx() {
  console.log('🧪 Test PPTX minimal - Phase 1: Structure de base');
  
  const service = new SwotPptxService();
  
  // Données de test minimales
  const businessPlan = {
    id: 'test-bp-1',
    title: 'Test Business Plan',
    date: '2024-01-01',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  };
  
  const swotItems = [
    {
      id: 'test-1',
      category: 'strengths' as const,
      title: 'Test Force',
      description: 'Test force',
      actionPlan: '',
      position: { x: 0, y: 0 },
      businessPlanId: 'test-bp-1',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    }
  ];
  
  try {
    console.log('📝 Génération du fichier PPTX...');
    const buffer = await service.generatePptx(businessPlan, swotItems);
    
    console.log(`✅ Fichier généré: ${buffer.length} bytes`);
    
    // Sauvegarder pour inspection
    fs.writeFileSync('test-minimal.pptx', buffer);
    console.log('💾 Fichier sauvegardé: test-minimal.pptx');
    
    // Vérifier les premiers bytes (signature ZIP)
    const signature = buffer.slice(0, 4);
    console.log('🔍 Signature du fichier:', signature.toString('hex'));
    
    if (signature.toString('hex') === '504b0304') {
      console.log('✅ Signature ZIP valide');
    } else {
      console.log('❌ Signature ZIP invalide');
    }
    
  } catch (error: any) {
    console.error('❌ Erreur:', error.message);
    console.error('📋 Stack:', error.stack);
  }
}

testMinimalPptx();