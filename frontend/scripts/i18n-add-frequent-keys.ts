#!/usr/bin/env tsx

/**
 * Script d'Ajout des Clés Fréquentes i18n
 * 
 * Ajoute les clés manquantes les plus fréquemment utilisées dans l'application.
 */

import { execSync } from 'node:child_process';

interface Translation {
  key: string;
  french: string;
  english: string;
  domain: string;
}

class I18nFrequentKeysAdder {
  private translations: Translation[] = [];

  constructor() {
    this.initializeFrequentKeys();
  }

  private initializeFrequentKeys(): void {
    // Navigation - clés très fréquentes
    this.addTranslation('domains.navigation.main.dashboard', 'Tableau de bord', 'Dashboard', 'navigation');
    this.addTranslation('domains.navigation.main.portfolio', 'Portfolio', 'Portfolio', 'navigation');
    this.addTranslation('domains.navigation.main.plan', 'Plan', 'Plan', 'navigation');
    this.addTranslation('domains.navigation.breadcrumbs.dashboard', 'Tableau de bord', 'Dashboard', 'navigation');
    this.addTranslation('domains.navigation.breadcrumbs.create', 'Créer', 'Create', 'navigation');
    this.addTranslation('domains.navigation.breadcrumbs.edit', 'Modifier', 'Edit', 'navigation');
    this.addTranslation('domains.navigation.breadcrumbs.detail', 'Détail', 'Detail', 'navigation');
    this.addTranslation('domains.navigation.breadcrumbs.enterprise', 'Entreprise', 'Enterprise', 'navigation');
    this.addTranslation('domains.navigation.businessPlans', 'Plans d\'Affaires', 'Business Plans', 'navigation');
    this.addTranslation('domains.navigation.customerReferences', 'Références Clients', 'Customer References', 'navigation');
    this.addTranslation('domains.navigation.dashboard', 'Tableau de bord', 'Dashboard', 'navigation');
    this.addTranslation('domains.navigation.packagedOfferings', 'Offres Packagées', 'Packaged Offerings', 'navigation');
    this.addTranslation('domains.navigation.profile', 'Profil', 'Profile', 'navigation');
    this.addTranslation('domains.navigation.settings', 'Paramètres', 'Settings', 'navigation');
    this.addTranslation('domains.navigation.plan.businessPlans', 'Plans d\'Affaires', 'Business Plans', 'navigation');
    this.addTranslation('domains.navigation.plan.cvp', 'CVP', 'CVP', 'navigation');
    this.addTranslation('domains.navigation.plan.matrix', 'Matrice', 'Matrix', 'navigation');
    this.addTranslation('domains.navigation.portfolio.apnDesignations', 'Désignations APN', 'APN Designations', 'navigation');
    this.addTranslation('domains.navigation.portfolio.customerReferences', 'Références Clients', 'Customer References', 'navigation');
    this.addTranslation('domains.navigation.portfolio.packagedOfferings', 'Offres Packagées', 'Packaged Offerings', 'navigation');
    this.addTranslation('domains.navigation.menu.changeLanguage', 'Changer de langue', 'Change language', 'navigation');
    this.addTranslation('domains.navigation.aideSurLaRoadmap', 'Aide sur la roadmap', 'Roadmap help', 'navigation');

    // Dashboard - métriques
    this.addTranslation('domains.dashboard.subtitle', 'Plateforme de gestion des partenariats AWS', 'AWS partnership management platform', 'dashboard');
    this.addTranslation('domains.dashboard.metrics.businessPlans.title', 'Plans d\'Affaires', 'Business Plans', 'dashboard');
    this.addTranslation('domains.dashboard.metrics.businessPlans.description', 'Gérez vos plans d\'affaires', 'Manage your business plans', 'dashboard');
    this.addTranslation('domains.dashboard.metrics.customerReferences.title', 'Références Clients', 'Customer References', 'dashboard');
    this.addTranslation('domains.dashboard.metrics.customerReferences.description', 'Portfolio de références clients', 'Customer references portfolio', 'dashboard');
    this.addTranslation('domains.dashboard.metrics.cvp.title', 'CVP', 'CVP', 'dashboard');
    this.addTranslation('domains.dashboard.metrics.cvp.description', 'Customer Value Propositions', 'Customer Value Propositions', 'dashboard');
    this.addTranslation('domains.dashboard.metrics.packagedOfferings.title', 'Offres Packagées', 'Packaged Offerings', 'dashboard');
    this.addTranslation('domains.dashboard.metrics.packagedOfferings.description', 'Catalogue d\'offres packagées', 'Packaged offerings catalog', 'dashboard');

    // États fréquents manquants
    this.addTranslation('domains.common.states.aucune', 'Aucune', 'None', 'common');
    this.addTranslation('domains.common.states.aucuneActionDisponible', 'Aucune action disponible', 'No action available', 'common');

    // Solution Matrix - clés fréquentes manquantes
    this.addTranslation('domains.solutionMatrix.detail.information', 'Informations', 'Information', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.detail.matrix', 'Matrice', 'Matrix', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.detail.period', 'Période', 'Period', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.detail.roadmap', 'Feuille de Route', 'Roadmap', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.detail.status', 'Statut', 'Status', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.detail.version', 'Version', 'Version', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.detail.viewFullRoadmap', 'Voir la feuille de route complète', 'View full roadmap', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.detail.workstreams', 'chantiers', 'workstreams', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.errors.matrixNotFound', 'Matrice non trouvée', 'Matrix not found', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.backToMatrices', 'Retour aux matrices', 'Back to matrices', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.deleteConfirm', 'Êtes-vous sûr de vouloir supprimer cette matrice ?', 'Are you sure you want to delete this matrix?', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.deleteError', 'Erreur lors de la suppression de la matrice', 'Error deleting matrix', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.exportSuccess', 'Export réussi', 'Export successful', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.loadingError', 'Erreur lors du chargement des matrices', 'Error loading matrices', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.loadingMatrix', 'Chargement de la matrice...', 'Loading matrix...', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.loadingMatrixError', 'Erreur de chargement de la matrice', 'Matrix loading error', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.matrixNotFound', 'Matrice non trouvée', 'Matrix not found', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.matrixNotFoundDescription', 'La matrice demandée n\'existe pas ou a été supprimée', 'The requested matrix does not exist or has been deleted', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.modify', 'Modifier', 'Modify', 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.noMatrixData', 'Aucune donnée de matrice', 'No matrix data', 'solution-matrix');
  }

  private addTranslation(key: string, french: string, english: string, domain: string): void {
    this.translations.push({ key, french, english, domain });
  }

  async runFrequentKeysAddition(): Promise<void> {
    console.log('🔑 Ajout des clés fréquentes manquantes...\n');

    let added = 0;
    let existing = 0;
    let errors = 0;

    const byDomain = this.groupByDomain(this.translations);

    for (const [domain, translations] of Object.entries(byDomain)) {
      console.log(`\n📁 Domaine: ${domain}`);
      
      for (const translation of translations) {
        try {
          const command = `npm run i18n:add "${translation.key}" "${translation.french}" "${translation.english}"`;
          execSync(command, { stdio: 'pipe' });
          
          console.log(`  ✅ ${translation.key}`);
          added++;
          
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          if (errorMessage.includes('existe déjà') || errorMessage.includes('already exists')) {
            console.log(`  ⚠️  ${translation.key} (existe déjà)`);
            existing++;
          } else {
            console.error(`  ❌ ${translation.key}: ${errorMessage.split('\n')[0]}`);
            errors++;
          }
        }
      }
    }

    console.log('\n📊 RÉSUMÉ DE L\'AJOUT DES CLÉS FRÉQUENTES');
    console.log('==========================================');
    console.log(`✅ Clés ajoutées: ${added}`);
    console.log(`⚠️  Clés existantes: ${existing}`);
    console.log(`❌ Erreurs: ${errors}`);
    console.log('==========================================\n');

    // Vérification finale
    console.log('🔍 Vérification du progrès...');
    try {
      const missingResult = execSync('npm run i18n:find-missing 2>&1', { encoding: 'utf8' });
      const lines = missingResult.split('\n');
      const summaryLine = lines.find(line => line.includes('Résumé:'));
      if (summaryLine) {
        console.log(`📈 ${summaryLine}`);
      }
    } catch (error) {
      console.log('📈 Vérification terminée');
    }

    console.log('\n🎉 Ajout des clés fréquentes terminé !');
  }

  private groupByDomain(translations: Translation[]): Record<string, Translation[]> {
    const grouped: Record<string, Translation[]> = {};
    
    for (const translation of translations) {
      if (!grouped[translation.domain]) {
        grouped[translation.domain] = [];
      }
      grouped[translation.domain].push(translation);
    }
    
    return grouped;
  }
}

// Exécution du script
async function main() {
  const adder = new I18nFrequentKeysAdder();
  await adder.runFrequentKeysAddition();
}

main().catch(console.error);

export { I18nFrequentKeysAdder };