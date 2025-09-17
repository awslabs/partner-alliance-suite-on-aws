# Rapport de Remplacement Automatique des Traductions

Généré le: 17/09/2025 09:24:56

## Résumé

- **Fichiers modifiés**: 47
- **Remplacements totaux**: 122
- **Moyenne par fichier**: 3

## Répartition par Catégorie

- **common**: 50 remplacements
- **states**: 33 remplacements
- **actions**: 18 remplacements
- **domains**: 13 remplacements
- **navigation**: 4 remplacements
- **forms**: 4 remplacements

## Clés les Plus Utilisées

- `common.passee`: 4 utilisations
- `domains.businessPlan`: 3 utilisations
- `common.planDeDeveloppementTechcorp2024`: 3 utilisations
- `common.actions.create`: 2 utilisations
- `common.actions.delete`: 2 utilisations
- `common.actions.back`: 2 utilisations
- `navigation.breadcrumbs.create`: 2 utilisations
- `actions.creer`: 2 utilisations
- `actions.supprimer`: 2 utilisations
- `actions.retour`: 2 utilisations

## Détail par Fichier

### lib\components\ui\ActionBar\ActionBar.test.ts

**16 remplacements**

- Ligne 510: `common.actions.create`
  - Avant: `'Créer'`
  - Après: `'{$t('common.actions.create')}'`

- Ligne 320: `common.actions.edit`
  - Avant: `'Modifier'`
  - Après: `'{$t('common.actions.edit')}'`

- Ligne 286: `common.actions.delete`
  - Avant: `'Supprimer'`
  - Après: `'{$t('common.actions.delete')}'`

- Ligne 334: `common.actions.save`
  - Avant: `'Sauvegarder'`
  - Après: `'{$t('common.actions.save')}'`

- Ligne 507: `common.actions.back`
  - Avant: `'Retour'`
  - Après: `'{$t('common.actions.back')}'`

- Ligne 559: `common.actions.info`
  - Avant: `'Information'`
  - Après: `'{$t('common.actions.info')}'`

- Ligne 559: `common.states.info`
  - Avant: `'Information'`
  - Après: `'{$t('common.states.info')}'`

- Ligne 334: `common.save`
  - Avant: `'Sauvegarder'`
  - Après: `'{$t('common.save')}'`

- Ligne 320: `navigation.breadcrumbs.edit`
  - Avant: `'Modifier'`
  - Après: `'{$t('navigation.breadcrumbs.edit')}'`

- Ligne 510: `navigation.breadcrumbs.create`
  - Avant: `'Créer'`
  - Après: `'{$t('navigation.breadcrumbs.create')}'`

- Ligne 510: `actions.creer`
  - Avant: `'Créer'`
  - Après: `'{$t('actions.creer')}'`

- Ligne 320: `actions.modifier`
  - Avant: `'Modifier'`
  - Après: `'{$t('actions.modifier')}'`

- Ligne 286: `actions.supprimer`
  - Avant: `'Supprimer'`
  - Après: `'{$t('actions.supprimer')}'`

- Ligne 334: `actions.sauvegarder`
  - Avant: `'Sauvegarder'`
  - Après: `'{$t('actions.sauvegarder')}'`

- Ligne 507: `actions.retour`
  - Avant: `'Retour'`
  - Après: `'{$t('actions.retour')}'`

- Ligne 559: `states.information`
  - Avant: `'Information'`
  - Après: `'{$t('states.information')}'`

### lib\stores\solution-matrix.ts

**11 remplacements**

- Ligne 198: `states.erreurLorsDeLaSuppressionDeLaMatrice`
  - Avant: `'Erreur lors de la suppression de la matrice'`
  - Après: `'{$t('states.erreurLorsDeLaSuppressionDeLaMatrice')}'`

- Ligne 459: `states.erreurLorsDuVote`
  - Avant: `'Erreur lors du vote'`
  - Après: `'{$t('states.erreurLorsDuVote')}'`

- Ligne 118: `states.erreurLorsDuChargementDeLaMatrice`
  - Avant: `'Erreur lors du chargement de la matrice'`
  - Après: `'{$t('states.erreurLorsDuChargementDeLaMatrice')}'`

- Ligne 146: `states.erreurLorsDeLaCreationDeLaMatrice`
  - Avant: `'Erreur lors de la création de la matrice'`
  - Après: `'{$t('states.erreurLorsDeLaCreationDeLaMatrice')}'`

- Ligne 174: `states.erreurLorsDeLaMiseAJourDeLaMatrice`
  - Avant: `'Erreur lors de la mise à jour de la matrice'`
  - Après: `'{$t('states.erreurLorsDeLaMiseAJourDeLaMatrice')}'`

- Ligne 243: `states.erreurLorsDeLaMiseAJourDeLaCellule`
  - Avant: `'Erreur lors de la mise à jour de la cellule'`
  - Après: `'{$t('states.erreurLorsDeLaMiseAJourDeLaCellule')}'`

- Ligne 500: `states.erreurLorsDeLaReinitialisationDesVotes`
  - Avant: `'Erreur lors de la réinitialisation des votes'`
  - Après: `'{$t('states.erreurLorsDeLaReinitialisationDesVotes')}'`

- Ligne 545: `states.erreurLorsDeLaReinitialisationDesVotesDeLaColonne`
  - Avant: `'Erreur lors de la réinitialisation des votes de la colonne'`
  - Après: `'{$t('states.erreurLorsDeLaReinitialisationDesVotesDeLaColonne')}'`

- Ligne 590: `states.erreurLorsDeLaReinitialisationDesVotesDeLaLigne`
  - Avant: `'Erreur lors de la réinitialisation des votes de la ligne'`
  - Après: `'{$t('states.erreurLorsDeLaReinitialisationDesVotesDeLaLigne')}'`

- Ligne 93: `states.erreurLorsDuChargementDesMatrices`
  - Avant: `'Erreur lors du chargement des matrices'`
  - Après: `'{$t('states.erreurLorsDuChargementDesMatrices')}'`

- Ligne 268: `states.erreurLorsDuChargementDesDonneesLiees`
  - Avant: `'Erreur lors du chargement des données liées'`
  - Après: `'{$t('states.erreurLorsDuChargementDesDonneesLiees')}'`

### lib\stores\working-backwards.ts

**9 remplacements**

- Ligne 232: `common.messages.unknownError`
  - Avant: `'Erreur inconnue'`
  - Après: `'{$t('common.messages.unknownError')}'`

- Ligne 228: `states.erreurLorsDeLaMiseAJourDeL`
  - Avant: `'Erreur lors de la mise à jour de l\'`
  - Après: `'{$t('states.erreurLorsDeLaMiseAJourDeL')}'`

- Ligne 172: `states.erreurLorsDeLaCreationDeL`
  - Avant: `'Erreur lors de la création de l\'`
  - Après: `'{$t('states.erreurLorsDeLaCreationDeL')}'`

- Ligne 261: `states.erreurLorsDeLaSuppressionDeL`
  - Avant: `'Erreur lors de la suppression de l\'`
  - Après: `'{$t('states.erreurLorsDeLaSuppressionDeL')}'`

- Ligne 232: `states.erreurInconnue`
  - Avant: `'Erreur inconnue'`
  - Après: `'{$t('states.erreurInconnue')}'`

- Ligne 342: `states.erreurLorsDeLaCreationDuPostIt`
  - Avant: `'Erreur lors de la création du post-it'`
  - Après: `'{$t('states.erreurLorsDeLaCreationDuPostIt')}'`

- Ligne 384: `states.erreurLorsDeLaMiseAJourDuPostIt`
  - Avant: `'Erreur lors de la mise à jour du post-it'`
  - Après: `'{$t('states.erreurLorsDeLaMiseAJourDuPostIt')}'`

- Ligne 451: `states.erreurLorsDuVote`
  - Avant: `'Erreur lors du vote'`
  - Après: `'{$t('states.erreurLorsDuVote')}'`

- Ligne 489: `states.erreurLorsDuRetraitDuVote`
  - Avant: `'Erreur lors du retrait du vote'`
  - Après: `'{$t('states.erreurLorsDuRetraitDuVote')}'`

### lib\components\ui\PageHeader.test.ts

**7 remplacements**

- Ligne 752: `common.actions.create`
  - Avant: `'Créer'`
  - Après: `'{$t('common.actions.create')}'`

- Ligne 611: `common.actions.delete`
  - Avant: `'Supprimer'`
  - Après: `'{$t('common.actions.delete')}'`

- Ligne 545: `common.actions.back`
  - Avant: `'Retour'`
  - Après: `'{$t('common.actions.back')}'`

- Ligne 752: `navigation.breadcrumbs.create`
  - Avant: `'Créer'`
  - Après: `'{$t('navigation.breadcrumbs.create')}'`

- Ligne 752: `actions.creer`
  - Avant: `'Créer'`
  - Après: `'{$t('actions.creer')}'`

- Ligne 611: `actions.supprimer`
  - Avant: `'Supprimer'`
  - Après: `'{$t('actions.supprimer')}'`

- Ligne 545: `actions.retour`
  - Avant: `'Retour'`
  - Après: `'{$t('actions.retour')}'`

### routes\dashboard\matrix\[id]\roadmap\edit\+page.svelte

**6 remplacements**

- Ligne 865: `common.states.inProgress`
  - Avant: `>En cours<`
  - Après: `>{$t('common.states.inProgress')}<`

- Ligne 857: `common.forms.status`
  - Avant: `>Statut<`
  - Après: `>{$t('common.forms.status')}<`

- Ligne 864: `common.planifie`
  - Avant: `>Planifié<`
  - Après: `>{$t('common.planifie')}<`

- Ligne 867: `common.bloque`
  - Avant: `>Bloqué<`
  - Après: `>{$t('common.bloque')}<`

- Ligne 59: `domains.businessPlan`
  - Avant: `"Business Plan"`
  - Après: `"{$t('domains.businessPlan')}"`

- Ligne 578: `domains.roadmap`
  - Avant: `"Roadmap"`
  - Après: `"{$t('domains.roadmap')}"`

### test\e2e\enterprise-workflow-simple.e2e.test.ts

**6 remplacements**

- Ligne 74: `common.planDeDeveloppementTechcorp2024`
  - Avant: `'Plan de développement TechCorp 2024'`
  - Après: `'{$t('common.planDeDeveloppementTechcorp2024')}'`

- Ligne 220: `common.serviceIaIndisponible`
  - Avant: `'Service IA indisponible'`
  - Après: `'{$t('common.serviceIaIndisponible')}'`

- Ligne 246: `common.technologieModifiee`
  - Avant: `'Technologie Modifiée'`
  - Après: `'{$t('common.technologieModifiee')}'`

- Ligne 405: `actions.configurezVotreEntreprisePourCreerUnBusinessPlan`
  - Avant: `'Configurez votre entreprise pour créer un Business Plan'`
  - Après: `'{$t('actions.configurezVotreEntreprisePourCreerUnBusinessPlan')}'`

- Ligne 482: `forms.version1`
  - Avant: `'Version 1'`
  - Après: `'{$t('forms.version1')}'`

- Ligne 483: `forms.version2`
  - Avant: `'Version 2'`
  - Après: `'{$t('forms.version2')}'`

### lib\types\domains.types.ts

**5 remplacements**

- Ligne 385: `common.passee`
  - Avant: `'passée'`
  - Après: `'{$t('common.passee')}'`

- Ligne 391: `common.archivee`
  - Avant: `'archivée'`
  - Après: `'{$t('common.archivee')}'`

- Ligne 367: `common.aDemarrer`
  - Avant: `'à démarrer'`
  - Après: `'{$t('common.aDemarrer')}'`

- Ligne 352: `common.serviceDelivery`
  - Avant: `'Service Delivery'`
  - Après: `'{$t('common.serviceDelivery')}'`

- Ligne 354: `common.serviceReady`
  - Avant: `'Service Ready'`
  - Après: `'{$t('common.serviceReady')}'`

### test\e2e\enterprise-workflow.e2e.test.ts

**5 remplacements**

- Ligne 57: `common.technologieEtServicesInformatiques`
  - Avant: `'Technologie et Services Informatiques'`
  - Après: `'{$t('common.technologieEtServicesInformatiques')}'`

- Ligne 87: `common.planDeDeveloppementTechcorp2024`
  - Avant: `'Plan de développement TechCorp 2024'`
  - Après: `'{$t('common.planDeDeveloppementTechcorp2024')}'`

- Ligne 59: `common.entrepriseSpecialiseeDansLesSolutionsLogicielles`
  - Avant: `'Entreprise spécialisée dans les solutions logicielles'`
  - Après: `'{$t('common.entrepriseSpecialiseeDansLesSolutionsLogicielles')}'`

- Ligne 234: `common.serviceIaIndisponible`
  - Avant: `'Service IA indisponible'`
  - Après: `'{$t('common.serviceIaIndisponible')}'`

- Ligne 283: `states.erreurTemporaire`
  - Avant: `'Erreur temporaire'`
  - Après: `'{$t('states.erreurTemporaire')}'`

### lib\hooks\useErrorHandler.test.ts

**4 remplacements**

- Ligne 364: `common.messages.notFound`
  - Avant: `'Ressource non trouvée'`
  - Après: `'{$t('common.messages.notFound')}'`

- Ligne 93: `common.reessayer`
  - Avant: `'Réessayer'`
  - Après: `'{$t('common.reessayer')}'`

- Ligne 364: `common.ressourceNonTrouvee`
  - Avant: `'Ressource non trouvée'`
  - Après: `'{$t('common.ressourceNonTrouvee')}'`

- Ligne 92: `states.erreurDeConnexion`
  - Avant: `'Erreur de connexion'`
  - Après: `'{$t('states.erreurDeConnexion')}'`

### test\e2e\enterprise-integration.e2e.test.ts

**4 remplacements**

- Ligne 76: `common.planDeDeveloppementTechcorp2024`
  - Avant: `'Plan de développement TechCorp 2024'`
  - Après: `'{$t('common.planDeDeveloppementTechcorp2024')}'`

- Ligne 100: `domains.matriceSolutionsTechcorp`
  - Avant: `'Matrice Solutions TechCorp'`
  - Après: `'{$t('domains.matriceSolutionsTechcorp')}'`

- Ligne 565: `states.erreurReseau`
  - Avant: `'Erreur réseau'`
  - Après: `'{$t('states.erreurReseau')}'`

- Ligne 724: `states.erreurDeValidation`
  - Avant: `'Erreur de validation'`
  - Après: `'{$t('states.erreurDeValidation')}'`

### test\integration\enterprise-integration.test.ts

**3 remplacements**

- Ligne 65: `actions.configurezVotreEntreprisePourCreerUnBusinessPlan`
  - Avant: `'Configurez votre entreprise pour créer un Business Plan'`
  - Après: `'{$t('actions.configurezVotreEntreprisePourCreerUnBusinessPlan')}'`

- Ligne 100: `actions.configurezVotreEntreprisePourCreerUneCvp`
  - Avant: `'Configurez votre entreprise pour créer une CVP'`
  - Après: `'{$t('actions.configurezVotreEntreprisePourCreerUneCvp')}'`

- Ligne 134: `actions.configurezVotreEntreprisePourCreerUneSolutionMatrix`
  - Avant: `'Configurez votre entreprise pour créer une Solution Matrix'`
  - Après: `'{$t('actions.configurezVotreEntreprisePourCreerUneSolutionMatrix')}'`

### lib\components\common\EnhancedErrorAlert.svelte

**2 remplacements**

- Ligne 141: `common.masquerLesDetails`
  - Avant: `'Masquer les détails'`
  - Après: `'{$t('common.masquerLesDetails')}'`

- Ligne 141: `common.afficherLesDetails`
  - Avant: `'Afficher les détails'`
  - Après: `'{$t('common.afficherLesDetails')}'`

### lib\components\domains\business-plan\MatrixTabWrapper.svelte

**2 remplacements**

- Ligne 126: `actions.supprimerLaMatrice`
  - Avant: `'Supprimer la matrice'`
  - Après: `'{$t('actions.supprimerLaMatrice')}'`

- Ligne 133: `actions.modifierLaMatrice`
  - Avant: `'Modifier la matrice'`
  - Après: `'{$t('actions.modifierLaMatrice')}'`

### lib\components\domains\business-plan\RoadmapTabWrapper.svelte

**2 remplacements**

- Ligne 118: `actions.supprimerLaRoadmap`
  - Avant: `'Supprimer la roadmap'`
  - Après: `'{$t('actions.supprimerLaRoadmap')}'`

- Ligne 125: `actions.modifierLaRoadmap`
  - Avant: `'Modifier la roadmap'`
  - Après: `'{$t('actions.modifierLaRoadmap')}'`

### lib\components\domains\enterprise\EnterpriseDetails.svelte

**2 remplacements**

- Ligne 76: `states.nonRenseigne`
  - Avant: `'Non renseigné'`
  - Après: `'{$t('states.nonRenseigne')}'`

- Ligne 394: `states.nonRenseignee`
  - Avant: `'Non renseignée'`
  - Après: `'{$t('states.nonRenseignee')}'`

### lib\services\api.service.ts

**2 remplacements**

- Ligne 113: `common.apiservice`
  - Avant: `'apiService'`
  - Après: `'{$t('common.apiservice')}'`

- Ligne 38: `forms.contentType`
  - Avant: `'Content-Type'`
  - Après: `'{$t('forms.contentType')}'`

### lib\services\solution-matrix.service.test.ts

**2 remplacements**

- Ligne 88: `common.service1`
  - Avant: `'Service 1'`
  - Après: `'{$t('common.service1')}'`

- Ligne 87: `common.clientA`
  - Avant: `'Client A'`
  - Après: `'{$t('common.clientA')}'`

### lib\stores\apn-designations.ts

**2 remplacements**

- Ligne 224: `common.passee`
  - Avant: `'passée'`
  - Après: `'{$t('common.passee')}'`

- Ligne 503: `common.archivee`
  - Avant: `'archivée'`
  - Après: `'{$t('common.archivee')}'`

### routes\dashboard\cvp\[id]\e2e-validation.test.ts

**2 remplacements**

- Ligne 389: `domains.testCvp`
  - Avant: `'Test CVP'`
  - Après: `'{$t('domains.testCvp')}'`

- Ligne 550: `domains.testCvpName`
  - Avant: `'Test CVP Name'`
  - Après: `'{$t('domains.testCvpName')}'`

### routes\dashboard\cvp\[id]\edit\+page.svelte

**2 remplacements**

- Ligne 78: `domains.selectedcvpTitle`
  - Avant: `', $selectedCVP.title) : $_('`
  - Après: `'{$t('domains.selectedcvpTitle')}'`

- Ligne 42: `states.erreurLorsDeLaMiseAJourDeLaCvp`
  - Avant: `'Erreur lors de la mise à jour de la CVP'`
  - Après: `'{$t('states.erreurLorsDeLaMiseAJourDeLaCvp')}'`

### routes\dashboard\packaged-offerings\[id]\edit\+page.svelte

**2 remplacements**

- Ligne 54: `common.offrePackagee`
  - Avant: `'offre packagée'`
  - Après: `'{$t('common.offrePackagee')}'`

- Ligne 54: `states.erreurLorsDeLaMiseAJourDeL`
  - Avant: `'Erreur lors de la mise à jour de l\'`
  - Après: `'{$t('states.erreurLorsDeLaMiseAJourDeL')}'`

### lib\components\domains\apn-designations\ApnDesignationForm.svelte

**1 remplacements**

- Ligne 355: `common.passee`
  - Avant: `'passée'`
  - Après: `'{$t('common.passee')}'`

### lib\components\domains\business-plan\SwotTabWrapper.svelte

**1 remplacements**

- Ligne 55: `domains.analyseSwot`
  - Avant: `'analyse SWOT'`
  - Après: `'{$t('domains.analyseSwot')}'`

### lib\components\domains\packaged-offerings\PackagedOfferingCard.svelte

**1 remplacements**

- Ligne 82: `states.nonSpecifiee`
  - Avant: `'Non spécifiée'`
  - Après: `'{$t('states.nonSpecifiee')}'`

### lib\components\narrative\NarrativeBlock.service.test.ts

**1 remplacements**

- Ligne 94: `domains.testCvp`
  - Avant: `'Test CVP'`
  - Après: `'{$t('domains.testCvp')}'`

### lib\components\ui\ActionBar\contexts.example.ts

**1 remplacements**

- Ligne 172: `actions.annulerLesModifications`
  - Avant: `'Annuler les modifications ?'`
  - Après: `'{$t('actions.annulerLesModifications')}'`

### lib\i18n\tests\lazy-loading.test.ts

**1 remplacements**

- Ligne 67: `navigation.main.portfolio`
  - Avant: `'Portfolio'`
  - Après: `'{$t('navigation.main.portfolio')}'`

### lib\services\apn-designations.service.ts

**1 remplacements**

- Ligne 225: `common.passee`
  - Avant: `'passée'`
  - Après: `'{$t('common.passee')}'`

### lib\services\completion.service.test.ts

**1 remplacements**

- Ligne 131: `domains.testBusinessPlan`
  - Avant: `'Test Business Plan'`
  - Après: `'{$t('domains.testBusinessPlan')}'`

### lib\services\enterprise-ai.service.ts

**1 remplacements**

- Ligne 292: `common.requeteAnnulee`
  - Avant: `'Requête annulée'`
  - Après: `'{$t('common.requeteAnnulee')}'`

### lib\services\enterprise.service.ts

**1 remplacements**

- Ligne 180: `common.entrepriseNonTrouveeCacheLocalNettoye`
  - Avant: `'Entreprise non trouvée - cache local nettoyé'`
  - Après: `'{$t('common.entrepriseNonTrouveeCacheLocalNettoye')}'`

### lib\services\error-handler.service.ts

**1 remplacements**

- Ligne 70: `common.reessayer`
  - Avant: `'Réessayer'`
  - Après: `'{$t('common.reessayer')}'`

### lib\services\navigation-context.integration.test.ts

**1 remplacements**

- Ligne 279: `common.integration`
  - Avant: `'intégration'`
  - Après: `'{$t('common.integration')}'`

### lib\services\navigation.service.test.ts

**1 remplacements**

- Ligne 340: `domains.monBusinessPlan`
  - Avant: `'Mon Business Plan'`
  - Après: `'{$t('domains.monBusinessPlan')}'`

### lib\stores\cvp.ts

**1 remplacements**

- Ligne 137: `states.erreurLorsDuChargementDesCvp`
  - Avant: `'Erreur lors du chargement des CVP'`
  - Après: `'{$t('states.erreurLorsDuChargementDesCvp')}'`

### lib\utils\enterprise-guard.ts

**1 remplacements**

- Ligne 100: `states.erreurLorsDeLaVerificationD`
  - Avant: `'Erreur lors de la vérification d\'`
  - Après: `'{$t('states.erreurLorsDeLaVerificationD')}'`

### routes\dashboard\apn-designations\[id]\+page.svelte

**1 remplacements**

- Ligne 280: `states.nonDefinie`
  - Avant: `>Non définie<`
  - Après: `>{$t('states.nonDefinie')}<`

### routes\dashboard\cvp\create\+page.svelte

**1 remplacements**

- Ligne 29: `states.erreurLorsDeLaCreationDeLaCvp`
  - Avant: `"Erreur lors de la création de la CVP"`
  - Après: `"{$t('states.erreurLorsDeLaCreationDeLaCvp')}"`

### routes\dashboard\matrix\+page.svelte

**1 remplacements**

- Ligne 79: `domains.domainsSolutionmatrixMessagesLoadingmatrices`
  - Avant: `'domains.solutionMatrix.messages.loadingMatrices'`
  - Après: `'{$t('domains.domainsSolutionmatrixMessagesLoadingmatrices')}'`

### routes\dashboard\matrix\[id]\edit\+page.svelte

**1 remplacements**

- Ligne 112: `domains.businessPlan`
  - Avant: `'Business Plan'`
  - Après: `'{$t('domains.businessPlan')}'`

### routes\dashboard\matrix\[id]\roadmap\+page.svelte

**1 remplacements**

- Ligne 105: `common.plannedS`
  - Avant: `'planned', // S'`
  - Après: `'{$t('common.plannedS')}'`

### routes\dashboard\swot\edit\+page.svelte

**1 remplacements**

- Ligne 227: `common.aDefinir`
  - Avant: `"À définir"`
  - Après: `"{$t('common.aDefinir')}"`

### shared-types.ts

**1 remplacements**

- Ligne 902: `common.grandeEntreprise`
  - Avant: `'Grande Entreprise'`
  - Après: `'{$t('common.grandeEntreprise')}'`

### test\components\TestAccessibilityComponent.svelte

**1 remplacements**

- Ligne 230: `actions.creerUnNouvelElement`
  - Avant: `'Créer un nouvel élément'`
  - Après: `'{$t('actions.creerUnNouvelElement')}'`

### test\e2e\i18n.test.ts

**1 remplacements**

- Ligne 329: `domains.businessPlan`
  - Avant: `'Business Plan'`
  - Après: `'{$t('domains.businessPlan')}'`

### test\services\working-backwards-export.service.test.ts

**1 remplacements**

- Ligne 168: `forms.titrePersonnalise`
  - Avant: `'Titre Personnalisé'`
  - Après: `'{$t('forms.titrePersonnalise')}'`

### test\utils\enterprise-guard.test.ts

**1 remplacements**

- Ligne 119: `common.serviceUnavailable`
  - Avant: `'Service unavailable'`
  - Après: `'{$t('common.serviceUnavailable')}'`


## Prochaines Étapes

1. **Tester l'application** pour vérifier que tous les remplacements fonctionnent
2. **Vérifier les imports** dans les fichiers modifiés
3. **Corriger manuellement** les cas complexes si nécessaire
4. **Valider les traductions** avec `npm run translation:validate`
