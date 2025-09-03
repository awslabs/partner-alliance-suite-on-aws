import { SwotPptxService } from './src/domains/business-plan/services/swot-pptx.service';
import type { BusinessPlan, SwotItem } from './src/shared/types/index';
import * as fs from 'fs';

/**
 * Script pour tester le service SWOT PPTX corrigé
 */

async function testCorrectedSwotService() {
  try {
    console.log('🧪 Test du service SWOT PPTX corrigé...');
    
    // Créer une instance du service
    const service = new SwotPptxService();
    
    // Données de test
    const mockBusinessPlan: BusinessPlan = {
      id: 'test-bp-id',
      title: 'Plan Stratégique Test',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'test-user'
    };
    
    const mockSwotItems: SwotItem[] = [
      // Forces
      {
        id: 'swot-1',
        businessPlanId: 'test-bp-id',
        category: 'strengths',
        title: 'Équipe expérimentée',
        description: 'Équipe expérimentée et motivée',
        actionPlan: 'Continuer à développer les compétences',
        position: { x: 0, y: 0 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      },
      {
        id: 'swot-2',
        businessPlanId: 'test-bp-id',
        category: 'strengths',
        title: 'Technologie innovante',
        description: 'Technologie innovante et brevetée',
        actionPlan: 'Protéger la propriété intellectuelle',
        position: { x: 0, y: 1 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      },
      {
        id: 'swot-3',
        businessPlanId: 'test-bp-id',
        category: 'strengths',
        title: 'Position marché',
        description: 'Position forte sur le marché local',
        actionPlan: 'Étendre la présence géographique',
        position: { x: 0, y: 2 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      },
      
      // Faiblesses
      {
        id: 'swot-4',
        businessPlanId: 'test-bp-id',
        category: 'weaknesses',
        title: 'Ressources limitées',
        description: 'Ressources financières limitées',
        actionPlan: 'Rechercher des investisseurs',
        position: { x: 1, y: 0 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      },
      {
        id: 'swot-5',
        businessPlanId: 'test-bp-id',
        category: 'weaknesses',
        title: 'Dépendance partenaires',
        description: 'Dépendance aux partenaires clés',
        actionPlan: 'Diversifier les partenariats',
        position: { x: 1, y: 1 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      },
      
      // Opportunités
      {
        id: 'swot-6',
        businessPlanId: 'test-bp-id',
        category: 'opportunities',
        title: 'Marché croissant',
        description: 'Marché en forte croissance',
        actionPlan: 'Accélérer le développement produit',
        position: { x: 0, y: 3 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      },
      {
        id: 'swot-7',
        businessPlanId: 'test-bp-id',
        category: 'opportunities',
        title: 'Réglementations favorables',
        description: 'Nouvelles réglementations favorables',
        actionPlan: 'Adapter l\'offre aux nouvelles règles',
        position: { x: 0, y: 4 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      },
      {
        id: 'swot-8',
        businessPlanId: 'test-bp-id',
        category: 'opportunities',
        title: 'Expansion internationale',
        description: 'Expansion internationale possible',
        actionPlan: 'Étudier les marchés cibles',
        position: { x: 0, y: 5 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      },
      
      // Menaces
      {
        id: 'swot-9',
        businessPlanId: 'test-bp-id',
        category: 'threats',
        title: 'Concurrence accrue',
        description: 'Concurrence accrue des géants du secteur',
        actionPlan: 'Différenciation par l\'innovation',
        position: { x: 1, y: 3 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      },
      {
        id: 'swot-10',
        businessPlanId: 'test-bp-id',
        category: 'threats',
        title: 'Instabilité économique',
        description: 'Instabilité économique mondiale',
        actionPlan: 'Diversifier les revenus',
        position: { x: 1, y: 4 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'test-user'
      }
    ];
    
    console.log(`📊 Génération PPTX avec ${mockSwotItems.length} éléments SWOT...`);
    
    // Générer le PPTX
    const buffer = await service.generatePptx(mockBusinessPlan, mockSwotItems, {
      customTitle: 'Analyse SWOT - Service Corrigé'
    });
    
    console.log(`✅ PPTX généré: ${buffer.length} bytes`);
    
    // Sauvegarder le fichier
    const filename = `swot-corrected-${Date.now()}.pptx`;
    fs.writeFileSync(filename, buffer);
    console.log(`💾 Fichier sauvegardé: ${filename}`);
    
    // Vérifier la signature ZIP
    const signature = buffer.subarray(0, 4);
    console.log(`🔍 Signature ZIP: ${signature.toString('hex')} (devrait être 504b0304)`);
    
    if (signature.toString('hex') === '504b0304') {
      console.log('✅ Signature ZIP correcte');
    } else {
      console.log('❌ Signature ZIP incorrecte');
      return false;
    }
    
    // Test de validité basique
    console.log('\n🔍 Test de validité du fichier généré...');
    console.log('💡 Vous pouvez maintenant tester le fichier avec:');
    console.log(`   npx ts-node test-pptx-validity.ts ${filename}`);
    
    console.log('\n🎉 Test du service SWOT corrigé terminé avec succès !');
    console.log('📋 Résumé:');
    console.log(`   - Business Plan: ${mockBusinessPlan.title}`);
    console.log(`   - Éléments SWOT: ${mockSwotItems.length}`);
    console.log(`   - Taille fichier: ${buffer.length} bytes`);
    console.log(`   - Fichier: ${filename}`);
    
    return true;
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
    return false;
  }
}

// Exécuter le test
if (require.main === module) {
  testCorrectedSwotService()
    .then(success => {
      if (success) {
        console.log('\n✅ Tous les tests sont passés !');
        process.exit(0);
      } else {
        console.log('\n❌ Des tests ont échoué !');
        process.exit(1);
      }
    })
    .catch(error => {
      console.error('❌ Erreur fatale:', error);
      process.exit(1);
    });
}