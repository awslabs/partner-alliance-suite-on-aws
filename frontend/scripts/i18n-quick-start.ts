#!/usr/bin/env tsx

/**
 * Script de Démarrage Rapide i18n
 * 
 * Ajoute rapidement les traductions les plus critiques pour stabiliser l'application.
 * Se concentre sur les éléments communs et les plus utilisés.
 */

import { execSync } from 'node:child_process';

interface Translation {
  key: string;
  french: string;
  english: string;
  priority: number;
}

class I18nQuickStart {
  private translations: Translation[] = [];

  constructor() {
    this.initializeCriticalTranslations();
  }

  /**
   * Initialise les traductions critiques
   */
  private initializeCriticalTranslations(): void {
    // États et messages les plus fréquents (Priorité 1)
    this.addTranslation('common.states.loading', 'Chargement...', 'Loading...', 1);
    this.addTranslation('common.states.saving', 'Enregistrement...', 'Saving...', 1);
    this.addTranslation('common.states.error', 'Erreur', 'Error', 1);
    this.addTranslation('common.states.success', 'Succès', 'Success', 1);
    this.addTranslation('common.states.vide', 'Vide', 'Empty', 1);
    this.addTranslation('common.states.nonSpecifiee', 'Non spécifiée', 'Not specified', 1);

    // Actions communes (Priorité 1)
    this.addTranslation('common.actions.save', 'Enregistrer', 'Save', 1);
    this.addTranslation('common.actions.cancel', 'Annuler', 'Cancel', 1);
    this.addTranslation('common.actions.create', 'Créer', 'Create', 1);
    this.addTranslation('common.actions.edit', 'Modifier', 'Edit', 1);
    this.addTranslation('common.actions.delete', 'Supprimer', 'Delete', 1);
    this.addTranslation('common.actions.retry', 'Réessayer', 'Retry', 1);
    this.addTranslation('common.actions.configure', 'Configurer', 'Configure', 1);
    this.addTranslation('common.actions.modify', 'Modifier', 'Modify', 1);

    // Messages d'erreur critiques (Priorité 1)
    this.addTranslation('common.errors.networkError', 'Erreur de connexion réseau', 'Network connection error', 1);
    this.addTranslation('common.errors.validationError', 'Erreur de validation', 'Validation error', 1);
    this.addTranslation('common.errors.loadingError', 'Erreur lors du chargement', 'Loading error', 1);
    this.addTranslation('common.errors.savingError', 'Erreur lors de la sauvegarde', 'Saving error', 1);

    // Navigation principale (Priorité 2)
    this.addTranslation('navigation.main.dashboard', 'Tableau de bord', 'Dashboard', 2);
    this.addTranslation('navigation.main.portfolio', 'Portfolio', 'Portfolio', 2);
    this.addTranslation('navigation.main.plan', 'Plan', 'Plan', 2);
    this.addTranslation('navigation.breadcrumbs.home', 'Accueil', 'Home', 2);
    this.addTranslation('navigation.breadcrumbs.back', 'Retour', 'Back', 2);

    // Dashboard (Priorité 2)
    this.addTranslation('domains.dashboard.hero.title', 'Partner Alliance Suite on AWS', 'Partner Alliance Suite on AWS', 2);
    this.addTranslation('domains.dashboard.hero.subtitle', 'Plateforme complète pour la gestion des partenariats AWS', 'Complete platform for AWS partnership management', 2);
    this.addTranslation('domains.dashboard.hero.description', 'Gérez vos plans d\'affaires, analyses SWOT, matrices de solutions et références clients en un seul endroit.', 'Manage your business plans, SWOT analyses, solution matrices and customer references in one place.', 2);
    this.addTranslation('domains.dashboard.hero.stats.modules', '12+ Modules', '12+ Modules', 2);
    this.addTranslation('domains.dashboard.hero.stats.cloudAws', '100% Cloud AWS', '100% AWS Cloud', 2);
    this.addTranslation('domains.dashboard.hero.stats.aiPowered', 'IA Intégrée', 'AI Powered', 2);
    this.addTranslation('domains.dashboard.hero.stats.possibilities', 'Possibilités Infinies', 'Infinite Possibilities', 2);

    // Business Plan - Éléments critiques (Priorité 3)
    this.addTranslation('domains.businessPlan.title', 'Plans d\'Affaires', 'Business Plans', 3);
    this.addTranslation('domains.businessPlan.create', 'Créer un Plan d\'Affaires', 'Create Business Plan', 3);
    this.addTranslation('domains.businessPlan.edit', 'Modifier le Plan d\'Affaires', 'Edit Business Plan', 3);
    
    // Tabs Business Plan
    this.addTranslation('domains.businessPlan.tabs.swot', 'Analyse SWOT', 'SWOT Analysis', 3);
    this.addTranslation('domains.businessPlan.tabs.matrix', 'Matrice de Solutions', 'Solution Matrix', 3);
    this.addTranslation('domains.businessPlan.tabs.roadmap', 'Feuille de Route', 'Roadmap', 3);

    // Messages Business Plan
    this.addTranslation('domains.businessPlan.messages.loadingPlans', 'Chargement des plans d\'affaires...', 'Loading business plans...', 3);
    this.addTranslation('domains.businessPlan.messages.noPlans', 'Aucun plan d\'affaires trouvé', 'No business plans found', 3);
    this.addTranslation('domains.businessPlan.messages.deleteConfirm', 'Êtes-vous sûr de vouloir supprimer ce plan d\'affaires ?', 'Are you sure you want to delete this business plan?', 3);
    this.addTranslation('domains.businessPlan.messages.organizationDescription', 'Gérez et organisez vos plans d\'affaires', 'Manage and organize your business plans', 3);

    // Champs Business Plan
    this.addTranslation('domains.businessPlan.fields.title', 'Titre', 'Title', 3);
    this.addTranslation('domains.businessPlan.fields.businessPlanTitle', 'Titre du Plan d\'Affaires', 'Business Plan Title', 3);
    this.addTranslation('domains.businessPlan.fields.date', 'Date', 'Date', 3);
    this.addTranslation('domains.businessPlan.fields.createdAt', 'Créé le', 'Created At', 3);
    this.addTranslation('domains.businessPlan.fields.updatedAt', 'Modifié le', 'Updated At', 3);

    // Placeholders Business Plan
    this.addTranslation('domains.businessPlan.placeholders.titleExample', 'Ex: Plan de croissance Q1 2024', 'Ex: Q1 2024 Growth Plan', 3);
    this.addTranslation('domains.businessPlan.placeholders.titleExampleDetailed', 'Saisissez un titre descriptif pour votre plan d\'affaires', 'Enter a descriptive title for your business plan', 3);

    // Customer References - Éléments critiques (Priorité 4)
    this.addTranslation('domains.customerReferences.title', 'Références Clients', 'Customer References', 4);
    this.addTranslation('domains.customerReferences.create', 'Créer une Référence', 'Create Reference', 4);
    this.addTranslation('domains.customerReferences.edit', 'Modifier la Référence', 'Edit Reference', 4);
    this.addTranslation('domains.customerReferences.create.title', 'Nouvelle Référence Client', 'New Customer Reference', 4);
    this.addTranslation('domains.customerReferences.create.subtitle', 'Ajoutez une nouvelle référence client à votre portfolio', 'Add a new customer reference to your portfolio', 4);
    this.addTranslation('domains.customerReferences.detail.title', 'Détails de la Référence', 'Reference Details', 4);
    this.addTranslation('domains.customerReferences.detail.subtitle', 'Consultez et gérez vos références clients', 'View and manage your customer references', 4);

    // CVP - Éléments critiques (Priorité 4)
    this.addTranslation('domains.cvp.title', 'Customer Value Proposition', 'Customer Value Proposition', 4);
    this.addTranslation('domains.cvp.messages.configureEnterprise', 'Configurez votre entreprise pour créer un CVP', 'Configure your enterprise to create a CVP', 4);

    // Solution Matrix - Éléments critiques (Priorité 4)
    this.addTranslation('domains.solutionMatrix.title', 'Matrices de Solutions', 'Solution Matrices', 4);
    this.addTranslation('domains.solutionMatrix.messages.loading', 'Chargement des matrices...', 'Loading matrices...', 4);
    this.addTranslation('domains.solutionMatrix.messages.noMatricesFound', 'Aucune matrice trouvée', 'No matrices found', 4);
    this.addTranslation('domains.solutionMatrix.messages.createFirstMatrix', 'Créez votre première matrice de solutions', 'Create your first solution matrix', 4);
    this.addTranslation('domains.solutionMatrix.messages.createMatrix', 'Créer une Matrice', 'Create Matrix', 4);

    // APN Designations - Éléments critiques (Priorité 5)
    this.addTranslation('domains.apnDesignations.title', 'Désignations APN', 'APN Designations', 5);
    this.addTranslation('domains.apnDesignations.create', 'Créer une Désignation', 'Create Designation', 5);
    this.addTranslation('domains.apnDesignations.create.title', 'Nouvelle Désignation APN', 'New APN Designation', 5);
    this.addTranslation('domains.apnDesignations.create.subtitle', 'Ajoutez une nouvelle désignation APN', 'Add a new APN designation', 5);

    // Packaged Offerings - Éléments critiques (Priorité 5)
    this.addTranslation('domains.packagedOfferings.title', 'Offres Packagées', 'Packaged Offerings', 5);
    this.addTranslation('domains.packagedOfferings.create', 'Créer une Offre', 'Create Offering', 5);
    this.addTranslation('domains.packagedOfferings.create.title', 'Nouvelle Offre Packagée', 'New Packaged Offering', 5);
    this.addTranslation('domains.packagedOfferings.create.subtitle', 'Créez une nouvelle offre packagée', 'Create a new packaged offering', 5);

    // SWOT - Éléments critiques (Priorité 3)
    this.addTranslation('domains.swot.title', 'Analyse SWOT', 'SWOT Analysis', 3);

    // Narratives - Éléments critiques (Priorité 5)
    this.addTranslation('domains.narratives.title', 'Narratives', 'Narratives', 5);

    // Enterprise - Éléments critiques (Priorité 5)
    this.addTranslation('domains.enterprise.title', 'Configuration Entreprise', 'Enterprise Configuration', 5);
  }

  /**
   * Ajoute une traduction à la liste
   */
  private addTranslation(key: string, french: string, english: string, priority: number): void {
    this.translations.push({ key, french, english, priority });
  }

  /**
   * Lance l'ajout rapide des traductions critiques
   */
  async runQuickStart(): Promise<void> {
    console.log('🚀 Démarrage rapide de la migration i18n...\n');

    // Trier par priorité
    const sortedTranslations = this.translations.sort((a, b) => a.priority - b.priority);
    
    let added = 0;
    let errors = 0;

    for (const translation of sortedTranslations) {
      try {
        console.log(`  ➕ Ajout: ${translation.key}`);
        
        const command = `npm run i18n:add "${translation.key}" "${translation.french}" "${translation.english}"`;
        execSync(command, { stdio: 'pipe' });
        
        added++;
        
      } catch (error) {
        // Ignorer les erreurs de clés déjà existantes
        const errorMessage = error instanceof Error ? error.message : String(error);
        if (errorMessage.includes('existe déjà') || errorMessage.includes('already exists')) {
          console.log(`  ⚠️  Existe déjà: ${translation.key}`);
        } else {
          console.error(`  ❌ Erreur pour ${translation.key}:`, errorMessage);
          errors++;
        }
      }
    }

    console.log('\n📊 RÉSUMÉ DU DÉMARRAGE RAPIDE');
    console.log('===============================');
    console.log(`✅ Traductions ajoutées: ${added}`);
    console.log(`⚠️  Traductions existantes: ${sortedTranslations.length - added - errors}`);
    console.log(`❌ Erreurs: ${errors}`);
    console.log('===============================\n');

    // Vérification rapide
    console.log('🔍 Vérification rapide...');
    try {
      const coverageResult = execSync('npm run i18n:coverage', { encoding: 'utf8' });
      console.log('✅ Vérification terminée\n');
      
      // Afficher un extrait du rapport de couverture
      const lines = coverageResult.split('\n');
      const summaryStart = lines.findIndex(line => line.includes('RÉSUMÉ GLOBAL'));
      if (summaryStart !== -1) {
        console.log('📈 COUVERTURE ACTUELLE:');
        for (let i = summaryStart; i < Math.min(summaryStart + 5, lines.length); i++) {
          if (lines[i].trim()) {
            console.log(`  ${lines[i]}`);
          }
        }
      }
      
    } catch (error) {
      console.error('❌ Erreur lors de la vérification:', error);
    }

    console.log('\n🎉 Démarrage rapide terminé !');
    console.log('\n📋 PROCHAINES ÉTAPES:');
    console.log('  1. Vérifiez les traductions ajoutées avec: npm run i18n:coverage');
    console.log('  2. Testez l\'application pour voir les améliorations');
    console.log('  3. Continuez avec la migration complète si nécessaire');
    console.log('  4. Utilisez: npm run i18n:find-missing pour voir les clés restantes');
  }
}

// Exécution du script
async function main() {
  const quickStart = new I18nQuickStart();
  await quickStart.runQuickStart();
}

// Exécution directe du script
main().catch(console.error);

export { I18nQuickStart };