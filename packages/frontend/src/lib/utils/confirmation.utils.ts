/**
 * Utilitaires de confirmation selon les règles UX
 * Remplace les modales par des confirmations natives
 */

import { _ } from '$lib/i18n';
import { get } from 'svelte/store';

export interface ConfirmationOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
}

/**
 * Affiche une confirmation native pour la suppression
 * @param itemName - Nom de l'élément à supprimer
 * @param itemType - Type d'élément (optionnel)
 * @returns Promise<boolean> - true si confirmé, false sinon
 */
export function confirmDelete(itemName: string, itemType?: string): boolean {
  const type = itemType ? ` ${itemType}` : '';
  const message = `Êtes-vous sûr de vouloir supprimer${type} "${itemName}" ?\n\nCette action est irréversible.`;
  
  return confirm(message);
}

/**
 * Affiche une confirmation native personnalisée
 * @param options - Options de confirmation
 * @returns boolean - true si confirmé, false sinon
 */
export function confirmAction(options: ConfirmationOptions): boolean {
  let message = options.title;
  
  if (options.message) {
    message += `\n\n${options.message}`;
  }
  
  return confirm(message);
}

/**
 * Affiche une confirmation pour une action destructive
 * @param actionName - Nom de l'action
 * @param consequences - Conséquences de l'action
 * @returns boolean - true si confirmé, false sinon
 */
export function confirmDestructiveAction(actionName: string, consequences?: string): boolean {
  let message = `Êtes-vous sûr de vouloir ${actionName} ?`;
  
  if (consequences) {
    message += `\n\n${consequences}`;
  }
  
  message += "Translation: domains.common.general.tesVousSRDeVouloirContin";
  
  return confirm(message);
}