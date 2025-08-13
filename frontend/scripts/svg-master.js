#!/usr/bin/env node

/**
 * Script maître pour la gestion complète du système SVG
 * Simplifie l'utilisation en proposant des workflows prédéfinis
 */

import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SVGMaster {
  constructor() {
    this.frontendDir = path.join(__dirname, '..');
  }

  async run(workflow, options = {}) {
    const { dryRun = false } = options;
    
    console.log(`🎯 SVG Master - Workflow: ${workflow} ${dryRun ? '(simulation)' : ''}\n`);
    
    try {
      switch (workflow) {
        case 'setup':
          await this.setupWorkflow(dryRun);
          break;
        case 'optimize':
          await this.optimizeWorkflow(dryRun);
          break;
        case 'maintain':
          await this.maintainWorkflow(dryRun);
          break;
        case 'analyze':
          await this.analyzeWorkflow();
          break;
        case 'clean':
          await this.cleanWorkflow(dryRun);
          break;
        default:
          this.showHelp();
          return;
      }
      
      console.log(`\n🎉 Workflow "${workflow}" ${dryRun ? 'simulé' : 'terminé'} avec succès !`);
      
    } catch (error) {
      console.error(`\n❌ Erreur dans le workflow "${workflow}" :`, error.message);
      process.exit(1);
    }
  }

  // Workflow 1: Configuration initiale (pour nouveaux projets)
  async setupWorkflow(dryRun) {
    console.log('🚀 Workflow SETUP - Configuration initiale du système SVG\n');
    
    console.log('📋 Étapes du workflow:');
    console.log('   1. Détection des SVG inline');
    console.log('   2. Ajout automatique de toutes les icônes');
    console.log('   3. Remplacement des SVG inline');
    console.log('   4. Génération de la documentation');
    console.log('   5. Vérification du système\n');
    
    await this.runStep('1/5', 'Détection des SVG inline', 'npm run svg:find');
    
    if (!dryRun) {
      await this.runStep('2/5', 'Ajout de toutes les icônes', 'npm run svg:add-all');
      await this.runStep('3/5', 'Remplacement des SVG inline', 'npm run svg:replace');
    } else {
      console.log('🔍 2/5: Simulation - Ajout de toutes les icônes');
      console.log('🔍 3/5: Simulation - Remplacement des SVG inline');
    }
    
    await this.runStep('4/5', 'Génération de la documentation', 'npm run svg:docs');
    await this.runStep('5/5', 'Vérification du système', 'npm run svg:verify');
  }

  // Workflow 2: Optimisation complète (pour projets existants)
  async optimizeWorkflow(dryRun) {
    console.log('⚡ Workflow OPTIMIZE - Optimisation complète du système\n');
    
    console.log('📋 Étapes du workflow:');
    console.log('   1. Analyse initiale');
    console.log('   2. Consolidation des icônes similaires');
    console.log('   3. Nettoyage des icônes inutilisées');
    console.log('   4. Vérification finale');
    console.log('   5. Analyse des résultats\n');
    
    await this.runStep('1/5', 'Analyse initiale', 'npm run svg:check-usage');
    
    const consolidateCmd = dryRun ? 'npm run svg:consolidate-dry' : 'npm run svg:consolidate';
    await this.runStep('2/5', 'Consolidation des similaires', consolidateCmd);
    
    const cleanCmd = dryRun ? 'npm run svg:clean-unused-dry' : 'npm run svg:clean-unused';
    await this.runStep('3/5', 'Nettoyage des inutilisées', cleanCmd);
    
    await this.runStep('4/5', 'Vérification finale', 'npm run svg:verify');
    await this.runStep('5/5', 'Analyse des résultats', 'npm run svg:check-usage');
  }

  // Workflow 3: Maintenance régulière
  async maintainWorkflow(dryRun) {
    console.log('🔧 Workflow MAINTAIN - Maintenance régulière du système\n');
    
    console.log('📋 Étapes du workflow:');
    console.log('   1. Détection de nouveaux SVG inline');
    console.log('   2. Ajout des nouvelles icônes (si trouvées)');
    console.log('   3. Vérification de l\'utilisation');
    console.log('   4. Mise à jour de la documentation\n');
    
    await this.runStep('1/4', 'Détection de nouveaux SVG', 'npm run svg:find');
    
    // Ici on pourrait ajouter une logique pour détecter s'il y a de nouveaux SVG
    console.log('🔍 2/4: Vérification des nouvelles icônes...');
    
    await this.runStep('3/4', 'Vérification de l\'utilisation', 'npm run svg:check-usage');
    await this.runStep('4/4', 'Mise à jour documentation', 'npm run svg:docs');
  }

  // Workflow 4: Analyse seulement
  async analyzeWorkflow() {
    console.log('📊 Workflow ANALYZE - Analyse complète du système\n');
    
    console.log('📋 Étapes du workflow:');
    console.log('   1. Vérification du système');
    console.log('   2. Analyse de l\'utilisation');
    console.log('   3. Détection des SVG inline restants\n');
    
    await this.runStep('1/3', 'Vérification du système', 'npm run svg:verify');
    await this.runStep('2/3', 'Analyse de l\'utilisation', 'npm run svg:check-usage');
    await this.runStep('3/3', 'Détection SVG inline', 'npm run svg:find');
  }

  // Workflow 5: Nettoyage seulement
  async cleanWorkflow(dryRun) {
    console.log('🧹 Workflow CLEAN - Nettoyage du système\n');
    
    console.log('📋 Étapes du workflow:');
    console.log('   1. Analyse de l\'utilisation');
    console.log('   2. Nettoyage des icônes inutilisées');
    console.log('   3. Vérification finale\n');
    
    await this.runStep('1/3', 'Analyse de l\'utilisation', 'npm run svg:check-usage');
    
    const cleanCmd = dryRun ? 'npm run svg:clean-unused-dry' : 'npm run svg:clean-unused';
    await this.runStep('2/3', 'Nettoyage des inutilisées', cleanCmd);
    
    await this.runStep('3/3', 'Vérification finale', 'npm run svg:verify');
  }

  async runStep(step, description, command) {
    console.log(`\n${step}: ${description}`);
    console.log(`Commande: ${command}\n`);
    
    try {
      execSync(command, { 
        cwd: this.frontendDir, 
        stdio: 'inherit',
        encoding: 'utf8'
      });
    } catch (error) {
      throw new Error(`Échec de l'étape ${step}: ${command}`);
    }
  }

  showHelp() {
    console.log('🎯 SVG Master - Gestionnaire principal du système SVG\n');
    
    console.log('📋 Workflows disponibles:\n');
    
    console.log('🚀 SETUP - Configuration initiale (nouveaux projets)');
    console.log('   npm run svg:master setup [--dry-run]');
    console.log('   • Détecte et centralise tous les SVG inline');
    console.log('   • Configure le système complet\n');
    
    console.log('⚡ OPTIMIZE - Optimisation complète');
    console.log('   npm run svg:master optimize [--dry-run]');
    console.log('   • Consolide les icônes similaires');
    console.log('   • Nettoie les icônes inutilisées');
    console.log('   • Optimise au maximum\n');
    
    console.log('🔧 MAINTAIN - Maintenance régulière');
    console.log('   npm run svg:master maintain [--dry-run]');
    console.log('   • Détecte les nouveaux SVG inline');
    console.log('   • Met à jour le système\n');
    
    console.log('📊 ANALYZE - Analyse seulement');
    console.log('   npm run svg:master analyze');
    console.log('   • Analyse l\'état du système');
    console.log('   • Génère des rapports\n');
    
    console.log('🧹 CLEAN - Nettoyage seulement');
    console.log('   npm run svg:master clean [--dry-run]');
    console.log('   • Nettoie les icônes inutilisées\n');
    
    console.log('🛠️  Outils spécialisés:\n');
    
    console.log('📝 Renommage d\'icônes:');
    console.log('   npm run svg:rename <ancien> <nouveau> [--dry-run]');
    console.log('   npm run svg:rename --suggest  # Suggestions\n');
    
    console.log('🔍 Scripts individuels:');
    console.log('   npm run svg:find              # Détecter SVG inline');
    console.log('   npm run svg:check-usage       # Analyser utilisation');
    console.log('   npm run svg:consolidate-dry   # Simuler consolidation');
    console.log('   npm run svg:clean-unused-dry  # Simuler nettoyage');
    console.log('   npm run svg:docs              # Générer documentation');
    console.log('   npm run svg:verify            # Vérifier système\n');
    
    console.log('💡 Workflows recommandés:\n');
    console.log('   Nouveau projet:     npm run svg:master setup');
    console.log('   Optimisation:       npm run svg:master optimize --dry-run');
    console.log('   Maintenance:        npm run svg:master maintain');
    console.log('   Avant release:      npm run svg:master analyze');
  }
}

// Gestion des arguments de ligne de commande
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run') || args.includes('-d');
const workflow = args.find(arg => !['--dry-run', '-d'].includes(arg));

// Exécution du script
const master = new SVGMaster();
master.run(workflow, { dryRun }).catch(console.error);