#!/usr/bin/env node

/**
 * Script d'optimisation complète du système d'icônes
 */

import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class IconOptimizer {
  constructor() {
    this.frontendDir = path.join(__dirname, '..');
  }

  async run(options = {}) {
    const { autoClean = false, dryRun = false } = options;
    
    console.log('🚀 Optimisation complète du système d\'icônes...\n');
    
    try {
      // Étape 1 : Vérifier l'utilisation
      console.log('📊 Étape 1/4 : Analyse de l\'utilisation des icônes');
      await this.runCommand('npm run svg:check-usage');
      
      // Étape 2 : Vérifier le système
      console.log('\n🔍 Étape 2/4 : Vérification du système SVG');
      await this.runCommand('npm run svg:verify');
      
      // Étape 3 : Nettoyage (optionnel)
      if (autoClean || dryRun) {
        console.log(`\n🧹 Étape 3/4 : ${dryRun ? 'Simulation du' : ''} Nettoyage des icônes inutilisées`);
        const cleanCommand = dryRun ? 'npm run svg:clean-unused-dry' : 'npm run svg:clean-unused';
        await this.runCommand(cleanCommand);
      } else {
        console.log('\n⏭️  Étape 3/4 : Nettoyage ignoré (utilisez --clean pour activer)');
      }
      
      // Étape 4 : Vérification finale
      console.log('\n✅ Étape 4/4 : Vérification finale');
      await this.runCommand('npm run svg:verify');
      
      console.log('\n🎉 Optimisation terminée avec succès !');
      this.printRecommendations(autoClean, dryRun);
      
    } catch (error) {
      console.error('\n❌ Erreur lors de l\'optimisation :', error.message);
      process.exit(1);
    }
  }

  async runCommand(command) {
    try {
      execSync(command, { 
        cwd: this.frontendDir, 
        stdio: 'inherit',
        encoding: 'utf8'
      });
    } catch (error) {
      throw new Error(`Échec de la commande: ${command}`);
    }
  }

  printRecommendations(autoClean, dryRun) {
    console.log('\n💡 Recommandations :');
    
    if (!autoClean && !dryRun) {
      console.log('   • Consultez le rapport d\'utilisation ci-dessus');
      console.log('   • Utilisez `npm run svg:optimize --clean` pour nettoyer automatiquement');
      console.log('   • Ou utilisez `npm run svg:optimize --dry-run` pour simuler le nettoyage');
    } else if (dryRun) {
      console.log('   • Utilisez `npm run svg:optimize --clean` pour effectuer le nettoyage réel');
    } else {
      console.log('   • Testez votre application pour vérifier que tout fonctionne');
      console.log('   • Commitez les changements après vérification');
    }
    
    console.log('   • Exécutez `npm run svg:optimize` régulièrement pour maintenir un système optimisé');
    console.log('   • Consultez docs/icons-reference.html pour voir toutes les icônes disponibles');
  }
}

// Gestion des arguments de ligne de commande
const args = process.argv.slice(2);
const autoClean = args.includes('--clean');
const dryRun = args.includes('--dry-run');

if (autoClean && dryRun) {
  console.error('❌ Erreur : --clean et --dry-run ne peuvent pas être utilisés ensemble');
  process.exit(1);
}

// Exécution du script
const optimizer = new IconOptimizer();
optimizer.run({ autoClean, dryRun }).catch(console.error);