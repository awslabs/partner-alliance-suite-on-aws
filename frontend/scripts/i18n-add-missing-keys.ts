#!/usr/bin/env tsx

/**
 * Script d'Ajout des Clés Manquantes i18n
 * 
 * Ajoute les clés manquantes les plus critiques en respectant la structure existante.
 * Utilise le format modulaire par domaine.
 */

import { execSync } from 'node:child_process';

interface Translation {
  key: string;
  french: string;
  english: string;
  priority: number;
  domain: string;
}

class I18nMissingKeysAdder {
  private translations: Translation[] = [];

  constructor() {
    this.initializeMissingKeys();
  }

  /**
   * Initialise les clés manquantes les plus critiques
   */
  private initializeMissingKeys(): void {
    // États critiques dans common
    this.addTranslation('domains.common.states.loading', 'Chargement...', 'Loading...', 1, 'common');
    this.addTranslation('domains.common.states.saving', 'Enregistrement...', 'Saving...', 1, 'common');
    this.addTranslation('domains.common.states.error', 'Erreur', 'Error', 1, 'common');
    this.addTranslation('domains.common.states.success', 'Succès', 'Success', 1, 'common');
    this.addTranslation('domains.common.states.vide', 'Vide', 'Empty', 1, 'common');
    this.addTranslation('domains.common.states.nonSpecifiee', 'Non spécifiée', 'Not specified', 1, 'common');
    this.addTranslation('domains.common.states.aucuneInformationTrouveePourCetteEntreprise', 'Aucune information trouvée pour cette entreprise', 'No information found for this enterprise', 1, 'common');
    this.addTranslation('domains.common.states.aucuneReferenceTrouvee', 'Aucune référence trouvée', 'No reference found', 1, 'common');
    this.addTranslation('domains.common.states.chargementAnalyseWorkingBackwardsPourCvp', 'Chargement analyse Working Backwards pour CVP', 'Loading Working Backwards analysis for CVP', 1, 'common');
    this.addTranslation('domains.common.states.chargementDuPrompt', 'Chargement du prompt...', 'Loading prompt...', 1, 'common');
    this.addTranslation('domains.common.states.chargementVersionNarrative', 'Chargement version narrative', 'Loading narrative version', 1, 'common');
    this.addTranslation('domains.common.states.connexionTermineeAvecSucces', 'Connexion terminée avec succès', 'Connection completed successfully', 1, 'common');
    this.addTranslation('domains.common.states.debutChargementNarratives', 'Début chargement narratives', 'Starting narratives loading', 1, 'common');
    this.addTranslation('domains.common.states.debutTelechargementDocx', 'Début téléchargement DOCX', 'Starting DOCX download', 1, 'common');
    this.addTranslation('domains.common.states.docxTelechargeAvecSucces', 'DOCX téléchargé avec succès', 'DOCX downloaded successfully', 1, 'common');
    this.addTranslation('domains.common.states.narrativeGenereAvecSucces', 'Narrative généré avec succès', 'Narrative generated successfully', 1, 'common');
    this.addTranslation('domains.common.states.narrativesChargesAvecSucces', 'Narratives chargés avec succès', 'Narratives loaded successfully', 1, 'common');
    this.addTranslation('domains.common.states.narrativeSupprimeAvecSucces', 'Narrative supprimé avec succès', 'Narrative deleted successfully', 1, 'common');
    this.addTranslation('domains.common.states.providerModelsLengthModeles', '{provider} ({models.length} modèles)', '{provider} ({models.length} models)', 1, 'common');
    this.addTranslation('domains.common.states.callbackSilencieuxTraiteAvecSucces', 'Callback silencieux traité avec succès', 'Silent callback processed successfully', 1, 'common');
    this.addTranslation('domains.common.states.rechargementDeLaDesignation', 'Rechargement de la désignation', 'Reloading designation', 1, 'common');
    this.addTranslation('domains.common.states.modifiezLesInformationsDeLaDesignationApn', 'Modifiez les informations de la désignation APN', 'Modify the APN designation information', 1, 'common');

    // Erreurs critiques dans common
    this.addTranslation('domains.common.errors.erreurChargementDesignation', 'Erreur chargement désignation', 'Designation loading error', 1, 'common');
    this.addTranslation('domains.common.errors.erreurCreationDesignation', 'Erreur création désignation', 'Designation creation error', 1, 'common');
    this.addTranslation('domains.common.errors.erreurCritiqueImpossibleDeChargerLesModeles', 'Erreur critique - Impossible de charger les modèles', 'Critical error - Unable to load models', 1, 'common');
    this.addTranslation('domains.common.errors.erreurDeValidation', 'Erreur de validation', 'Validation error', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeL', 'Erreur lors de l\'', 'Error during', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaCopieDuLien', 'Erreur lors de la copie du lien', 'Error copying link', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaCreation', 'Erreur lors de la création', 'Error during creation', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaGenerationDuNarrative', 'Erreur lors de la génération du narrative', 'Error generating narrative', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaRechercheDesReferencesClients', 'Erreur lors de la recherche des références clients', 'Error searching customer references', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaRecuperationDuPrompt', 'Erreur lors de la récupération du prompt', 'Error retrieving prompt', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaSauvegarde', 'Erreur lors de la sauvegarde', 'Error during save', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaSauvegardeDeLaRoadmap', 'Erreur lors de la sauvegarde de la roadmap', 'Error saving roadmap', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaSauvegardeDuNarrative', 'Erreur lors de la sauvegarde du narrative', 'Error saving narrative', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaSauvegardeVeuillezReessayer', 'Erreur lors de la sauvegarde. Veuillez réessayer', 'Error during save. Please try again', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDeLaSuppressionDuNarrative', 'Erreur lors de la suppression du narrative', 'Error deleting narrative', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuCallbackSilencieux', 'Erreur lors du callback silencieux', 'Error during silent callback', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuChargement', 'Erreur lors du chargement', 'Error during loading', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuChargementDeLaDesignation', 'Erreur lors du chargement de la désignation', 'Error loading designation', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuChargementDeLaMatrice', 'Erreur lors du chargement de la matrice', 'Error loading matrix', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuChargementDeLaVersionDuNarrative', 'Erreur lors du chargement de la version du narrative', 'Error loading narrative version', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuChargementDesNarratives', 'Erreur lors du chargement des narratives', 'Error loading narratives', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuChargementDesOffresPackagees', 'Erreur lors du chargement des offres packagées', 'Error loading packaged offerings', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuChargementDuBusinessPlanPourRoadmap', 'Erreur lors du chargement du business plan pour roadmap', 'Error loading business plan for roadmap', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuChargementDuNarrative', 'Erreur lors du chargement du narrative', 'Error loading narrative', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuRenduMarkdown', 'Erreur lors du rendu Markdown', 'Error rendering Markdown', 1, 'common');
    this.addTranslation('domains.common.errors.erreurLorsDuTelechargementDuDocx', 'Erreur lors du téléchargement du DOCX', 'Error downloading DOCX', 1, 'common');
    this.addTranslation('domains.common.errors.erreurMiseAJour', 'Erreur mise à jour', 'Update error', 1, 'common');
    this.addTranslation('domains.common.errors.erreurReseau', 'Erreur réseau', 'Network error', 1, 'common');
    this.addTranslation('domains.common.errors.erreurSuppression', 'Erreur suppression', 'Deletion error', 1, 'common');

    // Business Plan - Clés manquantes critiques
    this.addTranslation('domains.businessPlan.create', 'Créer un Plan d\'Affaires', 'Create Business Plan', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.edit', 'Modifier le Plan d\'Affaires', 'Edit Business Plan', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.errors.deletingError', 'Erreur lors de la suppression', 'Error during deletion', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.errors.updateError', 'Erreur lors de la mise à jour', 'Error during update', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.fields.businessPlanTitle', 'Titre du Plan d\'Affaires', 'Business Plan Title', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.fields.createdAt', 'Créé le', 'Created At', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.fields.date', 'Date', 'Date', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.fields.title', 'Titre', 'Title', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.fields.updatedAt', 'Modifié le', 'Updated At', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.messages.configureEnterpriseMessage', 'Configurez votre entreprise pour créer un plan d\'affaires', 'Configure your enterprise to create a business plan', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.messages.deleteConfirm', 'Êtes-vous sûr de vouloir supprimer ce plan d\'affaires ?', 'Are you sure you want to delete this business plan?', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.messages.loadingPlans', 'Chargement des plans d\'affaires...', 'Loading business plans...', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.messages.narrativeGenerated', 'Narrative généré', 'Narrative generated', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.messages.noPlans', 'Aucun plan d\'affaires trouvé', 'No business plans found', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.messages.organizationDescription', 'Gérez et organisez vos plans d\'affaires', 'Manage and organize your business plans', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.placeholders.titleExample', 'Ex: Plan de croissance Q1 2024', 'Ex: Q1 2024 Growth Plan', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.placeholders.titleExampleDetailed', 'Saisissez un titre descriptif pour votre plan d\'affaires', 'Enter a descriptive title for your business plan', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.suggestions.addRoadmap', 'Ajouter une feuille de route', 'Add roadmap', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.suggestions.completeSwot', 'Compléter l\'analyse SWOT', 'Complete SWOT analysis', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.suggestions.createFirstPlan', 'Créer votre premier plan', 'Create your first plan', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.suggestions.createMatrix', 'Créer une matrice', 'Create matrix', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.suggestions.createSwot', 'Créer une analyse SWOT', 'Create SWOT analysis', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.suggestions.emptyPlan', 'Plan vide', 'Empty plan', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.suggestions.generateNarrative', 'Générer un narrative', 'Generate narrative', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.suggestions.planComplete', 'Plan complet', 'Complete plan', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.tabs.matrix', 'Matrice de Solutions', 'Solution Matrix', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.tabs.roadmap', 'Feuille de Route', 'Roadmap', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.tabs.swot', 'Analyse SWOT', 'SWOT Analysis', 2, 'business-plan');
    this.addTranslation('domains.businessPlan.title', 'Plans d\'Affaires', 'Business Plans', 2, 'business-plan');

    // Customer References - Clés manquantes critiques
    this.addTranslation('domains.customerReferences.create', 'Créer une Référence', 'Create Reference', 3, 'customer-references');
    this.addTranslation('domains.customerReferences.create.subtitle', 'Ajoutez une nouvelle référence client à votre portfolio', 'Add a new customer reference to your portfolio', 3, 'customer-references');
    this.addTranslation('domains.customerReferences.create.title', 'Nouvelle Référence Client', 'New Customer Reference', 3, 'customer-references');
    this.addTranslation('domains.customerReferences.detail.editSubtitle', 'Modifiez les informations de cette référence client', 'Edit this customer reference information', 3, 'customer-references');
    this.addTranslation('domains.customerReferences.detail.subtitle', 'Consultez et gérez vos références clients', 'View and manage your customer references', 3, 'customer-references');
    this.addTranslation('domains.customerReferences.detail.title', 'Détails de la Référence', 'Reference Details', 3, 'customer-references');
    this.addTranslation('domains.customerReferences.edit', 'Modifier la Référence', 'Edit Reference', 3, 'customer-references');

    // APN Designations - Clés manquantes critiques
    this.addTranslation('domains.apnDesignations.create', 'Créer une Désignation', 'Create Designation', 4, 'apn-designations');
    this.addTranslation('domains.apnDesignations.create.subtitle', 'Ajoutez une nouvelle désignation APN', 'Add a new APN designation', 4, 'apn-designations');
    this.addTranslation('domains.apnDesignations.create.title', 'Nouvelle Désignation APN', 'New APN Designation', 4, 'apn-designations');
    this.addTranslation('domains.apnDesignations.detail.subtitle', 'Consultez et gérez vos désignations APN', 'View and manage your APN designations', 4, 'apn-designations');
    this.addTranslation('domains.apnDesignations.messages.createError', 'Erreur lors de la création de la désignation', 'Error creating designation', 4, 'apn-designations');
    this.addTranslation('domains.apnDesignations.title', 'Désignations APN', 'APN Designations', 4, 'apn-designations');

    // Packaged Offerings - Clés manquantes critiques
    this.addTranslation('domains.packagedOfferings.create', 'Créer une Offre', 'Create Offering', 5, 'packaged-offerings');
    this.addTranslation('domains.packagedOfferings.create.subtitle', 'Créez une nouvelle offre packagée', 'Create a new packaged offering', 5, 'packaged-offerings');
    this.addTranslation('domains.packagedOfferings.create.title', 'Nouvelle Offre Packagée', 'New Packaged Offering', 5, 'packaged-offerings');
    this.addTranslation('domains.packagedOfferings.messages.createError', 'Erreur lors de la création de l\'offre', 'Error creating offering', 5, 'packaged-offerings');
    this.addTranslation('domains.packagedOfferings.title', 'Offres Packagées', 'Packaged Offerings', 5, 'packaged-offerings');

    // CVP - Clés manquantes critiques
    this.addTranslation('domains.cvp.messages.configureEnterprise', 'Configurez votre entreprise pour créer un CVP', 'Configure your enterprise to create a CVP', 6, 'cvp');

    // Dashboard - Clés manquantes critiques
    this.addTranslation('domains.dashboard.hero.description', 'Gérez vos plans d\'affaires, analyses SWOT, matrices de solutions et références clients en un seul endroit.', 'Manage your business plans, SWOT analyses, solution matrices and customer references in one place.', 7, 'dashboard');
    this.addTranslation('domains.dashboard.hero.stats.aiPowered', 'IA Intégrée', 'AI Powered', 7, 'dashboard');
    this.addTranslation('domains.dashboard.hero.stats.cloudAws', '100% Cloud AWS', '100% AWS Cloud', 7, 'dashboard');
    this.addTranslation('domains.dashboard.hero.stats.modules', '12+ Modules', '12+ Modules', 7, 'dashboard');
    this.addTranslation('domains.dashboard.hero.stats.possibilities', 'Possibilités Infinies', 'Infinite Possibilities', 7, 'dashboard');
    this.addTranslation('domains.dashboard.hero.subtitle', 'Plateforme complète pour la gestion des partenariats AWS', 'Complete platform for AWS partnership management', 7, 'dashboard');
    this.addTranslation('domains.dashboard.hero.title', 'Partner Alliance Suite on AWS', 'Partner Alliance Suite on AWS', 7, 'dashboard');

    // Solution Matrix - Clés manquantes critiques (sélection)
    this.addTranslation('domains.solutionMatrix.actions.deleteMatrix', 'Supprimer la matrice', 'Delete matrix', 8, 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.actions.editMatrix', 'Modifier la matrice', 'Edit matrix', 8, 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.actions.retry', 'Réessayer', 'Retry', 8, 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.loading', 'Chargement des matrices...', 'Loading matrices...', 8, 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.noMatricesFound', 'Aucune matrice trouvée', 'No matrices found', 8, 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.createFirstMatrix', 'Créez votre première matrice de solutions', 'Create your first solution matrix', 8, 'solution-matrix');
    this.addTranslation('domains.solutionMatrix.messages.createMatrix', 'Créer une Matrice', 'Create Matrix', 8, 'solution-matrix');
  }

  /**
   * Ajoute une traduction à la liste
   */
  private addTranslation(key: string, french: string, english: string, priority: number, domain: string): void {
    this.translations.push({ key, french, english, priority, domain });
  }

  /**
   * Lance l'ajout des clés manquantes
   */
  async runMissingKeysAddition(): Promise<void> {
    console.log('🔑 Ajout des clés manquantes critiques...\n');

    // Trier par priorité
    const sortedTranslations = this.translations.sort((a, b) => a.priority - b.priority);

    let added = 0;
    let existing = 0;
    let errors = 0;

    // Grouper par domaine pour un affichage plus clair
    const byDomain = this.groupByDomain(sortedTranslations);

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

    console.log('\n📊 RÉSUMÉ DE L\'AJOUT DES CLÉS MANQUANTES');
    console.log('==========================================');
    console.log(`✅ Clés ajoutées: ${added}`);
    console.log(`⚠️  Clés existantes: ${existing}`);
    console.log(`❌ Erreurs: ${errors}`);
    console.log('==========================================\n');

    // Vérification rapide
    console.log('🔍 Vérification de la couverture...');
    try {
      const coverageResult = execSync('npm run i18n:coverage', { encoding: 'utf8' });

      // Extraire les informations de couverture
      const lines = coverageResult.split('\n');
      const summaryStart = lines.findIndex(line => line.includes('RÉSUMÉ GLOBAL'));
      if (summaryStart !== -1) {
        console.log('\n📈 COUVERTURE MISE À JOUR:');
        for (let i = summaryStart; i < Math.min(summaryStart + 5, lines.length); i++) {
          if (lines[i].trim()) {
            console.log(`  ${lines[i]}`);
          }
        }
      }

    } catch (error) {
      console.error('❌ Erreur lors de la vérification:', error);
    }

    console.log('\n🎉 Ajout des clés manquantes terminé !');
    console.log('\n📋 PROCHAINES ÉTAPES:');
    console.log('  1. Vérifiez les clés restantes: npm run i18n:find-missing');
    console.log('  2. Testez l\'application pour voir les améliorations');
    console.log('  3. Continuez avec les clés moins critiques si nécessaire');
  }

  /**
   * Groupe les traductions par domaine
   */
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
  const adder = new I18nMissingKeysAdder();
  await adder.runMissingKeysAddition();
}

main().catch(console.error);

export { I18nMissingKeysAdder };