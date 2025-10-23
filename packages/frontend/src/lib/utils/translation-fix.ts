/**
 * Correctif temporaire pour les traductions avec variables
 * À utiliser jusqu'à ce que le problème d'interpolation soit résolu
 */

import { get } from 'svelte/store';
import { _ } from '$lib/i18n';

/**
 * Fonction de traduction avec interpolation manuelle
 * Remplace les variables {variable} par leurs valeurs
 */
export function translateWithVariables(key: string, variables: Record<string, any> = {}): string {
  // Obtenir la traduction de base
  const baseTranslation = get(_)(key);
  
  // Si la traduction n'existe pas ou est identique à la clé, retourner la clé
  if (!baseTranslation || baseTranslation === key) {
    console.warn(`⚠️ Traduction manquante pour: ${key}`);
    return key;
  }
  
  // Remplacer manuellement les variables
  let result = baseTranslation;
  
  Object.entries(variables).forEach(([varName, value]) => {
    const regex = new RegExp(`\\{${varName}\\}`, 'g');
    result = result.replace(regex, String(value));
  });
  
  // Vérifier s'il reste des variables non remplacées
  const remainingVars = result.match(/\{[^}]+\}/g);
  if (remainingVars) {
    console.warn(`⚠️ Variables non remplacées dans "${key}": ${remainingVars.join(', ')}`);
    console.warn(`   Variables fournies:`, variables);
    console.warn(`   Traduction de base: "${baseTranslation}"`);
    console.warn(`   Résultat partiel: "${result}"`);
  }
  
  return result;
}

/**
 * Fonction spécialisée pour les statistiques de complétude
 */
export function translateCompletion(filled: number, total: number): string {
  return translateWithVariables('domains.enterprise.details.completion.fieldsCompleted', {
    filled,
    total
  });
}

/**
 * Fonction spécialisée pour le nombre d'employés
 */
export function translateEmployeeCount(count: number): string {
  if (count === 1) {
    return translateWithVariables('domains.enterprise.formatting.employees.single', { count });
  } else {
    return translateWithVariables('domains.enterprise.formatting.employees.plural', { 
      count: count.toLocaleString() 
    });
  }
}

/**
 * Fonction spécialisée pour le compteur de caractères
 */
export function translateCharacterCount(current: number, max: number): string {
  return translateWithVariables('domains.enterprise.form.characterCount', {
    current,
    max
  });
}