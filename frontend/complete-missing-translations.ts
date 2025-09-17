#!/usr/bin/env tsx

/**
 * Script pour compléter toutes les traductions manquantes en français
 * Identifie les clés présentes en anglais mais absentes en français et les ajoute
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface TranslationFile {
  [key: string]: any;
}

/**
 * Obtient toutes les clés d'un objet de traduction de manière récursive
 */
function getAllKeys(obj: any, prefix: string = ''): Set<string> {
  const keys = new Set<string>();
  
  for (const [key, value] of Object.entries(obj)) {
    // Ignorer les métadonnées et commentaires
    if (key.startsWith('_') || key === 'meta') {
      continue;
    }
    
    const fullKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      // Récursion pour les objets imbriqués
      const nestedKeys = getAllKeys(value, fullKey);
      nestedKeys.forEach(k => keys.add(k));
    } else if (typeof value === 'string') {
      // Clé finale
      keys.add(fullKey);
    }
  }
  
  return keys;
}

/**
 * Obtient une valeur imbriquée avec la notation pointée
 */
function getNestedValue(obj: any, path: string): any {
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = current[key];
    } else {
      return undefined;
    }
  }
  
  return current;
}

/**
 * Définit une valeur imbriquée avec la notation pointée
 */
function setNestedValue(obj: any, path: string, value: any): void {
  const keys = path.split('.');
  let current = obj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!current[key] || typeof current[key] !== 'object') {
      current[key] = {};
    }
    current = current[key];
  }
  
  current[keys[keys.length - 1]] = value;
}

/**
 * Traduit automatiquement une clé anglaise vers le français
 */
function autoTranslate(englishText: string, key: string): string {
  // Dictionnaire de traductions communes
  const translations: Record<string, string> = {
    // Actions communes
    'Create': 'Créer',
    'Edit': 'Modifier',
    'Delete': 'Supprimer',
    'Save': 'Sauvegarder',
    'Cancel': 'Annuler',
    'Back': 'Retour',
    'Close': 'Fermer',
    'Confirm': 'Confirmer',
    'Export': 'Exporter',
    'Import': 'Importer',
    'Copy': 'Copier',
    'Duplicate': 'Dupliquer',
    'Archive': 'Archiver',
    'Restore': 'Restaurer',
    'Publish': 'Publier',
    'Draft': 'Brouillon',
    'Preview': 'Aperçu',
    'Refresh': 'Actualiser',
    'Search': 'Rechercher',
    'Filter': 'Filtrer',
    'Sort': 'Trier',
    'Select': 'Sélectionner',
    'Select All': 'Tout sélectionner',
    'Deselect All': 'Tout désélectionner',
    'Next': 'Suivant',
    'Previous': 'Précédent',
    'Continue': 'Continuer',
    'Finish': 'Terminer',
    'Submit': 'Soumettre',
    'Reset': 'Réinitialiser',
    'Clear': 'Effacer',
    'Undo': 'Annuler',
    'Redo': 'Refaire',
    'Download': 'Télécharger',
    'Upload': 'Téléverser',
    'Share': 'Partager',
    'Print': 'Imprimer',
    'Help': 'Aide',
    'Settings': 'Paramètres',
    'Logout': 'Déconnexion',
    'Login': 'Connexion',
    'Show': 'Afficher',
    'Information': 'Information',
    'Available actions': 'Actions disponibles',
    
    // États
    'Loading...': 'Chargement...',
    'Saving...': 'Sauvegarde...',
    'Deleting...': 'Suppression...',
    'Processing...': 'Traitement...',
    'Uploading...': 'Téléversement...',
    'Downloading...': 'Téléchargement...',
    'Connecting...': 'Connexion...',
    'Disconnected': 'Déconnecté',
    'Connected': 'Connecté',
    'Online': 'En ligne',
    'Offline': 'Hors ligne',
    'Success': 'Succès',
    'Error': 'Erreur',
    'Warning': 'Avertissement',
    'No items': 'Aucun élément',
    'Not found': 'Non trouvé',
    'No results': 'Aucun résultat',
    'No data': 'Aucune donnée',
    'Published': 'Publié',
    'Archived': 'Archivé',
    'Active': 'Actif',
    'Inactive': 'Inactif',
    'Pending': 'En attente',
    'Approved': 'Approuvé',
    'Rejected': 'Rejeté',
    'Completed': 'Terminé',
    'In Progress': 'En cours',
    'Cancelled': 'Annulé',
    'Expired': 'Expiré',
    'Valid': 'Valide',
    'Invalid': 'Invalide',
    
    // Formulaires
    'This field is required': 'Ce champ est requis',
    'Invalid format': 'Format invalide',
    'Too short (minimum {min} characters)': 'Trop court (minimum {min} caractères)',
    'Too long (maximum {max} characters)': 'Trop long (maximum {max} caractères)',
    'Invalid email address': 'Adresse email invalide',
    'Invalid URL': 'URL invalide',
    'Invalid date': 'Date invalide',
    'Invalid number': 'Nombre invalide',
    'Passwords do not match': 'Les mots de passe ne correspondent pas',
    'Password too weak': 'Mot de passe trop faible',
    'File too large (maximum {max})': 'Fichier trop volumineux (maximum {max})',
    'File type not allowed': 'Type de fichier non autorisé',
    'This value already exists': 'Cette valeur existe déjà',
    'Minimum value: {min}': 'Valeur minimale : {min}',
    'Maximum value: {max}': 'Valeur maximale : {max}',
    'Select an option': 'Sélectionnez une option',
    'Enter a value': 'Saisissez une valeur',
    'Choose file': 'Choisir un fichier',
    'Drag and drop a file here': 'Glissez-déposez un fichier ici',
    'Optional': 'Optionnel',
    
    // Messages
    'Save successful': 'Sauvegarde réussie',
    'Save error': 'Erreur de sauvegarde',
    'Delete successful': 'Suppression réussie',
    'Delete error': 'Erreur de suppression',
    'Are you sure you want to delete this item?': 'Êtes-vous sûr de vouloir supprimer cet élément ?',
    'Are you sure you want to delete these {count} items?': 'Êtes-vous sûr de vouloir supprimer ces {count} éléments ?',
    'You have unsaved changes': 'Vous avez des modifications non sauvegardées',
    'Are you sure you want to leave this page?': 'Êtes-vous sûr de vouloir quitter cette page ?',
    'Network connection error': 'Erreur de connexion réseau',
    'Server error': 'Erreur serveur',
    'Unauthorized access': 'Accès non autorisé',
    'Access forbidden': 'Accès interdit',
    'Resource not found': 'Ressource non trouvée',
    'Request timeout': 'Délai d\'attente dépassé',
    'Connection lost': 'Connexion perdue',
    'Please try again': 'Veuillez réessayer',
    'Contact support': 'Contacter le support',
    'Session expired': 'Session expirée',
    'Login required': 'Connexion requise',
    'Access denied': 'Accès refusé',
    'Operation successful': 'Opération réussie',
    'Operation failed': 'Opération échouée',
    'Validation failed': 'Validation échouée',
    'Data corrupted': 'Données corrompues',
    'Service unavailable': 'Service indisponible',
    'Maintenance mode': 'Mode maintenance',
    
    // Temps
    'Now': 'Maintenant',
    'Today': 'Aujourd\'hui',
    'Yesterday': 'Hier',
    'Tomorrow': 'Demain',
    'This week': 'Cette semaine',
    'Last week': 'La semaine dernière',
    'Next week': 'La semaine prochaine',
    'This month': 'Ce mois-ci',
    'Last month': 'Le mois dernier',
    'Next month': 'Le mois prochain',
    'This year': 'Cette année',
    'Last year': 'L\'année dernière',
    'Next year': 'L\'année prochaine',
    'seconds': 'secondes',
    'minutes': 'minutes',
    'hours': 'heures',
    'days': 'jours',
    'weeks': 'semaines',
    'months': 'mois',
    'years': 'années',
    'ago': 'il y a',
    'in': 'dans',
    'at': 'à',
    'on': 'le',
    'from': 'de',
    'to': 'à',
    'until': 'jusqu\'à',
    'since': 'depuis',
    
    // Pagination
    'Page': 'Page',
    'of': 'sur',
    'items': 'éléments',
    'items per page': 'éléments par page',
    'Showing': 'Affichage',
    'First': 'Premier',
    'Last': 'Dernier',
    'Go to page': 'Aller à la page',
    'No items to display': 'Aucun élément à afficher',
    
    // Navigation
    'Home': 'Accueil',
    'Profile': 'Profil',
    'About': 'À propos',
    'Contact': 'Contact',
    'Privacy': 'Confidentialité',
    'Terms of Service': 'Conditions d\'utilisation',
    'Change language': 'Changer de langue',
    
    // Placeholders
    'Search...': 'Rechercher...',
    'your@email.com': 'votre@email.com',
    'Name': 'Nom',
    'Title': 'Titre',
    'Description': 'Description',
    'https://example.com': 'https://exemple.com',
    'Phone number': 'Numéro de téléphone',
    'Address': 'Adresse',
    'City': 'Ville',
    'Country': 'Pays',
    'ZIP code': 'Code postal'
  };
  
  // Recherche directe
  if (translations[englishText]) {
    return translations[englishText];
  }
  
  // Recherche partielle pour les phrases complexes
  for (const [en, fr] of Object.entries(translations)) {
    if (englishText.includes(en)) {
      return englishText.replace(en, fr);
    }
  }
  
  // Si aucune traduction trouvée, retourner le texte anglais avec un marqueur
  console.warn(`⚠️ Traduction manuelle requise pour: "${englishText}" (clé: ${key})`);
  return `[FR] ${englishText}`;
}

/**
 * Fonction principale
 */
async function completeMissingTranslations(): Promise<void> {
  console.log('🚀 COMPLÉTION DES TRADUCTIONS MANQUANTES');
  console.log('=' .repeat(60));
  
  const frPath = join('src/lib/i18n/locales', 'fr.json');
  const enPath = join('src/lib/i18n/locales', 'en.json');
  
  // Charger les fichiers
  console.log('📁 Chargement des fichiers de traduction...');
  const frTranslations = JSON.parse(readFileSync(frPath, 'utf-8'));
  const enTranslations = JSON.parse(readFileSync(enPath, 'utf-8'));
  
  // Obtenir toutes les clés
  const frKeys = getAllKeys(frTranslations);
  const enKeys = getAllKeys(enTranslations);
  
  console.log(`🔑 Clés françaises: ${frKeys.size}`);
  console.log(`🔑 Clés anglaises: ${enKeys.size}`);
  
  // Identifier les clés manquantes
  const missingKeys = Array.from(enKeys).filter(key => !frKeys.has(key));
  
  console.log(`❌ Clés manquantes en français: ${missingKeys.length}`);
  
  if (missingKeys.length === 0) {
    console.log('✅ Toutes les traductions sont déjà complètes !');
    return;
  }
  
  // Ajouter les traductions manquantes
  let addedCount = 0;
  let manualCount = 0;
  
  for (const key of missingKeys) {
    const englishValue = getNestedValue(enTranslations, key);
    
    if (typeof englishValue === 'string') {
      const frenchValue = autoTranslate(englishValue, key);
      setNestedValue(frTranslations, key, frenchValue);
      
      if (frenchValue.startsWith('[FR]')) {
        manualCount++;
        console.log(`🔧 Traduction manuelle requise: ${key}`);
      } else {
        addedCount++;
        console.log(`✅ Ajouté: ${key} = "${frenchValue}"`);
      }
    }
  }
  
  // Mettre à jour les métadonnées
  if (frTranslations._metadata) {
    frTranslations._metadata.lastUpdated = new Date().toISOString();
    frTranslations._metadata.completeness = Math.round((frKeys.size + addedCount) / enKeys.size * 100);
  }
  
  if (frTranslations.meta) {
    frTranslations.meta.lastUpdated = new Date().toISOString();
    frTranslations.meta.completeness = Math.round((frKeys.size + addedCount) / enKeys.size * 100);
  }
  
  // Sauvegarder le fichier mis à jour
  writeFileSync(frPath, JSON.stringify(frTranslations, null, 2), 'utf-8');
  
  console.log('\n📊 RÉSUMÉ');
  console.log('=' .repeat(60));
  console.log(`✅ Traductions ajoutées automatiquement: ${addedCount}`);
  console.log(`🔧 Traductions nécessitant une révision manuelle: ${manualCount}`);
  console.log(`📈 Nouveau taux de complétude: ${Math.round((frKeys.size + addedCount) / enKeys.size * 100)}%`);
  console.log(`💾 Fichier sauvegardé: ${frPath}`);
  
  if (manualCount > 0) {
    console.log('\n⚠️ ATTENTION:');
    console.log(`${manualCount} traductions sont marquées [FR] et nécessitent une révision manuelle.`);
    console.log('Recherchez "[FR]" dans le fichier fr.json pour les identifier.');
  }
}

// Exécuter le script
completeMissingTranslations().catch(console.error);