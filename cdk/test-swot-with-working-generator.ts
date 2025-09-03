import { SwotPptxGenerator } from './generate-swot-pptx';
import * as fs from 'fs';

/**
 * Script pour tester la génération SWOT avec le générateur qui fonctionne
 */

interface SwotData {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

async function testSwotWithWorkingGenerator() {
  try {
    console.log('🧪 Test de génération SWOT avec le générateur qui fonctionne...');
    
    // Créer une instance du générateur
    const generator = new SwotPptxGenerator();
    
    // Données SWOT réalistes
    const swotData: SwotData = {
      strengths: [
        'Équipe expérimentée et motivée',
        'Technologie innovante et brevetée',
        'Position forte sur le marché local',
        'Processus qualité certifiés',
        'Relations clients solides'
      ],
      weaknesses: [
        'Ressources financières limitées',
        'Dépendance aux partenaires clés',
        'Processus internes à améliorer',
        'Manque de visibilité internationale',
        'Équipe commerciale réduite'
      ],
      opportunities: [
        'Marché en forte croissance (+15% par an)',
        'Nouvelles réglementations favorables',
        'Expansion internationale possible',
        'Partenariats stratégiques potentiels',
        'Digitalisation du secteur'
      ],
      threats: [
        'Concurrence accrue des géants du secteur',
        'Instabilité économique mondiale',
        'Évolution rapide des technologies',
        'Changements réglementaires imprévisibles',
        'Pression sur les marges'
      ]
    };
    
    console.log(`📊 Génération PPTX SWOT avec ${Object.values(swotData).flat().length} éléments...`);
    
    // Générer le PPTX
    const buffer = await generator.generateSwotPptx(
      'Analyse SWOT Complète - Test Fonctionnel',
      swotData
    );
    
    console.log(`✅ PPTX généré: ${buffer.length} bytes`);
    
    // Sauvegarder le fichier
    const filename = `swot-functional-test-${Date.now()}.pptx`;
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
    
    console.log('\n🎉 Test de génération SWOT terminé avec succès !');
    console.log('📋 Résumé:');
    console.log(`   - Forces: ${swotData.strengths.length} éléments`);
    console.log(`   - Faiblesses: ${swotData.weaknesses.length} éléments`);
    console.log(`   - Opportunités: ${swotData.opportunities.length} éléments`);
    console.log(`   - Menaces: ${swotData.threats.length} éléments`);
    console.log(`   - Taille fichier: ${buffer.length} bytes`);
    console.log(`   - Fichier: ${filename}`);
    
    console.log('\n💡 Vous pouvez maintenant:');
    console.log(`   1. Tester la validité: npx ts-node test-pptx-validity.ts ${filename}`);
    console.log(`   2. Ouvrir le fichier dans PowerPoint pour vérifier qu'il fonctionne`);
    console.log(`   3. Utiliser cette structure XML dans le service SWOT existant`);
    
    return true;
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
    return false;
  }
}

// Exécuter le test
if (require.main === module) {
  testSwotWithWorkingGenerator()
    .then(success => {
      if (success) {
        console.log('\n✅ Test réussi ! Le générateur SWOT fonctionne correctement.');
        process.exit(0);
      } else {
        console.log('\n❌ Test échoué !');
        process.exit(1);
      }
    })
    .catch(error => {
      console.error('❌ Erreur fatale:', error);
      process.exit(1);
    });
}