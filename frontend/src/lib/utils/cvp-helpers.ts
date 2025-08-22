import type { CVPStatus, CVP, WorkingBackwardsAnalysis, PackagedOffering } from '$lib/types/domains.types';
import { CVP_STATUSES } from '$lib/types/domains.types';

/**
 * Formate une date ISO en format français
 */
export function formatDate(dateString: string | undefined): string {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('fr-FR');
}

/**
 * Obtient le label d'un statut CVP
 */
export function getStatusLabel(status: CVPStatus): string {
  const statusConfig = CVP_STATUSES.find(s => s.value === status);
  return statusConfig?.label || status;
}

/**
 * Obtient la classe CSS pour un badge de statut CVP
 */
export function getStatusBadgeClass(status: CVPStatus): string {
  const statusConfig = CVP_STATUSES.find(s => s.value === status);
  switch (statusConfig?.color) {
    case 'green': return 'badge-success';
    case 'orange': return 'badge-warning';
    case 'red': return 'badge-error';
    case 'gray': return 'badge-ghost';
    default: return 'badge-neutral';
  }
}

/**
 * Obtient la description d'un statut CVP
 */
export function getStatusDescription(status: CVPStatus): string {
  const statusConfig = CVP_STATUSES.find(s => s.value === status);
  return statusConfig?.description || '';
}

/**
 * Valide un titre de CVP
 */
export function validateCVPTitle(title: string): string | null {
  if (!title.trim()) {
    return "Le titre est requis";
  }
  if (title.trim().length < 3) {
    return "Le titre doit contenir au moins 3 caractères";
  }
  if (title.trim().length > 200) {
    return "Le titre ne peut pas dépasser 200 caractères";
  }
  return null;
}

/**
 * Nettoie et formate un titre de CVP
 */
export function sanitizeCVPTitle(title: string): string {
  return title.trim().replace(/\s+/g, ' ');
}

// ============================================================================
// WORKING BACKWARDS VALIDATION FUNCTIONS
// ============================================================================

/**
 * Interface pour le résultat de validation
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Vérifie si l'analyse Working Backwards contient des données
 * pour générer un narrative CVP (version simplifiée sans restrictions)
 * 
 * @param analysis - L'analyse Working Backwards à valider
 * @returns boolean - true si l'analyse existe avec au moins un post-it
 */
export function checkWorkingBackwardsCompleteness(analysis: WorkingBackwardsAnalysis | null | undefined): boolean {
  if (!analysis) return false;
  
  // Vérifier que l'analyse existe et contient au moins un post-it avec du contenu
  if (!analysis.postIts || analysis.postIts.length === 0) {
    return false;
  }
  
  // Vérifier qu'il y a au moins un post-it avec du contenu (même minimal)
  const hasAnyContent = analysis.postIts.some(postIt => 
    postIt.content && postIt.content.trim().length > 0
  );
  
  return hasAnyContent;
}

/**
 * Valide les prérequis pour générer un narrative CVP (version simplifiée)
 * Vérifie seulement les données essentielles
 * 
 * @param cvp - La CVP pour laquelle générer le narrative
 * @param workingBackwards - L'analyse Working Backwards associée
 * @param packagedOffering - L'offre packagée associée (optionnelle)
 * @returns ValidationResult - Résultat de la validation avec erreurs détaillées
 */
export function validateCVPNarrativePrerequisites(
  cvp: CVP | null | undefined,
  workingBackwards: WorkingBackwardsAnalysis | null | undefined,
  packagedOffering?: PackagedOffering | null | undefined
): ValidationResult {
  const errors: string[] = [];
  
  // Validation de la CVP (essentielle)
  if (!cvp) {
    errors.push("CVP manquante");
    return { isValid: false, errors };
  }
  
  if (!cvp.title || cvp.title.trim().length === 0) {
    errors.push("Le titre de la CVP est requis");
  }
  
  // Validation de l'analyse Working Backwards (simplifiée)
  if (!workingBackwards) {
    errors.push("Analyse Working Backwards manquante");
  } else if (workingBackwards.cvpId !== cvp.id) {
    errors.push("L'analyse Working Backwards n'est pas associée à cette CVP");
  }
  
  // Note: Toutes les autres validations sont supprimées pour permettre la génération
  // même avec des données partielles
  
  return {
    isValid: errors.length === 0,
    errors
  };
}