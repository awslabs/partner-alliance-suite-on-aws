import type { CVPStatus, CVP, WorkingBackwardsAnalysis, PackagedOffering } from '$lib/types/domains.types';
import { CVP_STATUSES } from '$lib/types/domains.types';
import { _ } from '$lib/i18n';
import { get } from 'svelte/store';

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
 * Vérifie si l'analyse Working Backwards est suffisamment complète
 * pour générer un narrative CVP de qualité
 * 
 * @param analysis - L'analyse Working Backwards à valider
 * @returns boolean - true si l'analyse contient au moins 3 questions avec du contenu substantiel
 */
export function checkWorkingBackwardsCompleteness(analysis: WorkingBackwardsAnalysis | null | undefined): boolean {
  if (!analysis) return false;

  // Vérifier que l'analyse existe et contient des post-its
  if (!analysis.postIts || analysis.postIts.length === 0) {
    return false;
  }

  // Grouper les post-its par question
  const questionGroups = new Map<string, string[]>();

  analysis.postIts.forEach(postIt => {
    if (postIt.content && postIt.content.trim().length > 0) {
      const question = postIt.question;
      if (!questionGroups.has(question)) {
        questionGroups.set(question, []);
      }
      questionGroups.get(question)!.push(postIt.content.trim());
    }
  });

  // Vérifier qu'il y a au moins 3 questions différentes
  if (questionGroups.size < 3) {
    return false;
  }

  // Vérifier que chaque question a du contenu substantiel (au moins 20 caractères)
  for (const [question, contents] of questionGroups) {
    const totalContent = contents.join(' ');
    if (totalContent.length < 20) {
      return false;
    }
  }

  return true;
}

/**
 * Valide les prérequis pour générer un narrative CVP
 * 
 * @param cvp - La CVP pour laquelle générer le narrative
 * @param workingBackwards - L'analyse Working Backwards associée
 * @param packagedOffering - L'offre packagée associée (optionnelle)
 * @returns ValidationResult - Résultat de la validation avec erreurs détaillées
 */
export function validateCVPNarrativePrerequisites(cvp: CVP | null | undefined,
  workingBackwards: WorkingBackwardsAnalysis | null | undefined,
  packagedOffering?: PackagedOffering | null | undefined
): ValidationResult {
  const errors: string[] = [];

  // Vérifier que la CVP existe
  if (!cvp) {
    errors.push("CVP manquante");
    return {
      isValid: false,
      errors
    };
  }

  if (!cvp.title || cvp.title.trim().length === 0) {
    errors.push("Le titre de la CVP est requis");
  }

  // Vérifier que la CVP est dans un état valide
  if (cvp.status !== 'active' && cvp.status !== 'draft') {
    errors.push("La CVP doit être active ou en brouillon pour générer un narrative");
  }

  // Validation de l'analyse Working Backwards
  if (!workingBackwards) {
    errors.push("Analyse Working Backwards manquante");
  } else {
    if (workingBackwards.cvpId !== cvp.id) {
      errors.push("L'analyse Working Backwards n'est pas associée à cette CVP");
    }

    if (!checkWorkingBackwardsCompleteness(workingBackwards)) {
      errors.push("L'analyse Working Backwards doit contenir au moins 3 questions avec du contenu substantiel");
    }

    // Recommandations pour améliorer la qualité
    const questionTypes = new Set(workingBackwards?.postIts.map(p => p.question) || []);
    if (!questionTypes.has('customer')) {
      errors.push("Il est recommandé de définir le client cible pour un narrative de qualité");
    }
  }

  // Validation de l'offre packagée (si référencée)
  if (cvp.packagedOfferingId && !packagedOffering) {
    errors.push("L'offre packagée associée à la CVP est introuvable");
  } else if (packagedOffering && packagedOffering.status !== 'active') {
    errors.push("L'offre packagée doit être active pour être incluse dans le narrative");
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}