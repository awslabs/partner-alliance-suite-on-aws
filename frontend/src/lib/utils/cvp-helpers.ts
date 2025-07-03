import type { CVPStatus } from '$lib/types/domains.types';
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