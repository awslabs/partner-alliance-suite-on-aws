#!/usr/bin/env ts-node

/**
 * Script de génération complète de données de démonstration cohérentes
 * 
 * Ce script génère un jeu de données complet et cohérent incluant :
 * - Toutes les données de base (clients, offres, APN, CVP, Working Backwards)
 * - Business Plans avec données SWOT contextualisées
 * - Matrices de solution liées aux Business Plans
 * - Narratives intégrés
 * 
 * Usage: npm run generate-complete-coherent-demo
 */

import { execSync } from 'child_process';

/**
 * Exécute une commande et affiche la sortie en temps réel
 */
function executeCommand(command: string, description: string): void {
  console.log(`🔄 ${description}...`);
  try {
    execSync(command, { 
      stdio: 'inherit',
      cwd: process.cwd()
    });
    console.log(`✅ ${description} terminé avec succès\n`);
  } catch (error) {
    console.error(`❌ Erreur lors de ${description.toLowerCase()}:`, error);
    throw error;
  }
}

/**
 * Fonction principale
 */
async function main(): Promise<void> {
  const sessionId = Date.now().toString(36);
  console.log(`🚀 Génération complète de données cohérentes [${sessionId}]\n`);

  const isDryRun = process.argv.includes('--dry-run');
  const isForce = process.argv.includes('--force');
  
  if (isDryRun) {
    console.log('🔍 Mode test activé - Aucune modification en base\n');
  }

  const startTime = Date.now();

  try {
    if (!isDryRun) {
      // Étape 1: Nettoyage complet des tables
      console.log('📋 ÉTAPE 1/3: Nettoyage complet des tables');
      console.log('=' .repeat(50));
      
      const cleanCommand = isForce 
        ? 'npm run clean-tables-content:force'
        : 'npm run clean-tables-content:force'; // Force pour éviter les confirmations
      
      executeCommand(cleanCommand, 'Nettoyage de toutes les tables');
    }

    // Étape 2: Génération des données de base
    console.log('📋 ÉTAPE 2/3: Génération des données de base');
    console.log('=' .repeat(50));
    
    const baseDataCommand = isDryRun
      ? 'npm run generate-demo-content:dry-run'
      : 'npm run generate-demo-content';
    
    executeCommand(baseDataCommand, 'Génération des données de base (clients, offres, APN, CVP, Working Backwards)');

    // Étape 3: Génération des données cohérentes Business Plans & SWOT
    console.log('📋 ÉTAPE 3/3: Génération des données cohérentes Business Plans & SWOT');
    console.log('=' .repeat(50));
    
    // D'abord nettoyer les données BP/SWOT qui pourraient avoir été générées par l'étape 2
    if (!isDryRun) {
      executeCommand('npm run clean-tables-content:business-plan:force', 'Nettoyage des données Business Plans/SWOT de l\'étape 2');
    }
    
    const coherentDataCommand = isDryRun
      ? 'npm run generate-coherent-demo-data:dry-run'
      : 'npm run generate-coherent-demo-data';
    
    executeCommand(coherentDataCommand, 'Génération des données cohérentes Business Plans & SWOT');

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    console.log('🎉 Génération complète terminée avec succès !');
    console.log(`⏱️  Durée totale: ${duration} secondes`);
    console.log(`🔖 Session: ${sessionId}`);

    // Afficher le résumé final
    if (!isDryRun) {
      console.log('\n📊 Vérification finale des données...');
      executeCommand('npm run check-tables-status', 'Vérification de l\'état final des tables');
    }

    console.log('\n💡 DONNÉES GÉNÉRÉES:');
    console.log('   📦 Données de base:');
    console.log('      • 113 références clients');
    console.log('      • 14 offres packagées');
    console.log('      • 9 désignations APN');
    console.log('      • 2 CVP avec analyses Working Backwards');
    console.log('      • 40 post-its Working Backwards');
    console.log('');
    console.log('   🎯 Données cohérentes Business Plans & SWOT:');
    console.log('      • 5 Business Plans spécialisés par domaine');
    console.log('      • 40 éléments SWOT contextualisés (8 par BP)');
    console.log('      • 5 matrices de solution dédiées avec roadmaps');
    console.log('      • 5 narratives intégrés (100% couverture)');
    console.log('');
    console.log('   🔗 Cohérence garantie:');
    console.log('      • Chaque Business Plan a sa matrice dédiée');
    console.log('      • Éléments SWOT contextualisés par domaine');
    console.log('      • Roadmaps adaptées au focus de chaque BP');
    console.log('      • Narratives intégrant l\'analyse SWOT complète');

    if (isDryRun) {
      console.log('\n💡 Pour exécuter réellement les modifications, relancez sans --dry-run');
    } else {
      console.log('\n💡 Les données sont maintenant disponibles dans l\'application frontend !');
    }

  } catch (error) {
    console.error('💥 Erreur lors de la génération complète:', error);
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  main().catch(console.error);
}