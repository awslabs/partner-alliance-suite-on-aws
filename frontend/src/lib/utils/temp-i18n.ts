/**
 * Utilitaire temporaire pour remplacer $t en attendant la correction complète de l'i18n
 * À supprimer une fois que le système d'i18n est correctement configuré
 */

const translations: Record<string, string> = {
  // Messages d'erreur communs
  'states.erreurChargementEntreprise': 'Erreur chargement entreprise',
  'states.erreurLorsDuChargementDesCvp': 'Erreur lors du chargement des CVP',
  'states.erreurCreationCvp': 'Erreur création CVP',
  'states.erreurLorsDeLaCreationDeLaCvp': 'Erreur lors de la création de la CVP',
  'states.erreurLorsDuChargementDuSwot': 'Erreur lors du chargement du SWOT',
  'states.narrativeblockChargeAvecSucces': 'NarrativeBlock chargé avec succès',
  'states.erreurLorsDuChargementDuNarrativeblock': 'Erreur lors du chargement du NarrativeBlock',
  'states.chargementDeLaPageCvp': 'Chargement de la page CVP',
  'states.entrepriseReinitialiseeAvecSucces': 'Entreprise réinitialisée avec succès',
  'states.erreurReinitialisationEntreprise': 'Erreur réinitialisation entreprise',
  'states.erreurLorsDeLaReinitialisation': 'Erreur lors de la réinitialisation',
  'states.entrepriseCreeeAvecSucces': 'Entreprise créée avec succès',
  'states.erreurCreationEntreprise': 'Erreur création entreprise',
  'states.erreurLorsDeLaCreation': 'Erreur lors de la création',
  'states.entrepriseSauvegardeeAvecSucces': 'Entreprise sauvegardée avec succès',
  'states.erreurLorsDeLaSauvegarde': 'Erreur lors de la sauvegarde',
  
  // Navigation et labels
  'navigation.plan.cvp': 'CVP',
  'navigation.plan.businessPlans': 'Business Plans',
  'navigation.plan.matrix': 'Matrice',
  'domains.businessPlan': 'Business Plan',
  'domains.matricesDeSolutions': 'Matrices de Solutions',
  'domains.roadmap': 'Roadmap',
  'domains.matrice': 'Matrice',
  'domains.editionRoadmap': 'Édition Roadmap',
  'domains.editionDeLaRoadmap': 'Édition de la Roadmap',
  
  // Actions
  'actions.configurezVotreEntreprisePourCreerUnBusinessPlan': 'Configurez votre entreprise pour créer un Business Plan',
  'actions.configurezVotreEntreprisePourCreerUneCvp': 'Configurez votre entreprise pour créer une CVP',
  'common.monEntreprise': 'Mon Entreprise',
  'common.entrepriseChargee': 'Entreprise chargée',
  'common.creationEntreprise': 'Création entreprise',
  'common.nouvelElement': 'Nouvel élément',
  'common.actions.edit': 'Modifier',
  'common.actions.save': 'Sauvegarder',
  'common.ajouterUneActivite': 'Ajouter une activité',
  
  // Formulaires
  'forms.nomDeVotreEntreprise': 'Nom de votre entreprise',
  'forms.descriptionDuJalon': 'Description du jalon',
  'common.exPlanStrategique2024AnalyseQ12024': 'ex: Plan Stratégique 2024 - Analyse Q1 2024',
  
  // Messages
  'messages.vousAvezDesModificationsNonSauvegardeesEtesVousSurDeVouloirQuitter': 'Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir quitter ?',
  'actions.etesVousSurDeVouloirSupprimerCetteActivite': 'Êtes-vous sûr de vouloir supprimer cette activité ?',
  'actions.etesVousSurDeVouloirSupprimerCeJalon': 'Êtes-vous sûr de vouloir supprimer ce jalon ?',
  'actions.modifierLeJalon': 'Modifier le jalon',
  'navigation.breadcrumbs.edit': 'Modifier',
  
  // Domaines spécifiques
  'domains.impossibleDeChargerLesElementsSwot': 'Impossible de charger les éléments SWOT',
  'domains.editionSwotCurrentbusinessplanTitle': 'Édition SWOT',
  'forms.dateFormatdateCurrentbusinessplanDateSauvegardeAutomatique': 'Sauvegarde automatique'
};

export function $t(key: string): string {
  return translations[key] || key;
}

// Export t as alias for $t
export const t = $t;

// Export par défaut pour compatibilité
export default $t;

// Ajout de traductions supplémentaires
const additionalTranslations: Record<string, string> = {
    'states.erreurChargementStatistiquesCvp': 'Erreur chargement statistiques CVP',
    'common.exportPowerpointDemarre': 'Export PowerPoint démarré',
    'common.exportPowerpointReussi': 'Export PowerPoint réussi',
    'domains.organisezVosAnalysesStrategiquesParProjetOuPeriodeAvecDesBusinessPlansStructures': 'Organisez vos analyses stratégiques par projet ou période avec des Business Plans structurés',
    'domains.narrativeGenerePourLeBp': 'Narrative généré pour le BP',
    'common.exPlanStrategique2024': 'ex: Plan Stratégique 2024',
    'forms.creeLeFormatdateCurrentbusinessplanCreatedatModifieLeFormatdateCurrentbusinessplanUpdatedat': 'Créé le {date} - Modifié le {date}',
    'states.vide': 'Vide',
    'domains.commencezAEcrireVotreNarrative': 'Commencez à écrire votre narrative...',
    'states.erreurLorsDeLaSauvegardeDeLaRoadmap': 'Erreur lors de la sauvegarde de la roadmap',
    'states.erreurLorsDuChargementDeLaMatrice': 'Erreur lors du chargement de la matrice',
    'domains.impossibleDeChargerLaMatrice': 'Impossible de charger la matrice',
    'domains.roadmapCreee': 'Roadmap créée',
    'actions.impossibleDeCreerLaRoadmap': 'Impossible de créer la roadmap',
    'domains.matriceChargeePourCreationRoadmap': 'Matrice chargée pour création roadmap',
    'states.erreurLorsDuChargementDuBusinessPlanPourRoadmap': 'Erreur lors du chargement du business plan pour roadmap',
    'actions.aideSurLaRoadmapNNCliquezSurUnChantierPourVoirSesActionsNSurvolezUneActivitePourLaModifierSupprimerNUtilisezLaBarreDActionsGlobalePourAjouterDesChantiers': 'Aide sur la Roadmap\\n\\nCliquez sur un chantier pour voir ses actions\\nSurvolez une activité pour la modifier/supprimer\\nUtilisez la barre d\'actions globale pour ajouter des chantiers'
};

// Fusionner les traductions
Object.assign(translations, additionalTranslations);