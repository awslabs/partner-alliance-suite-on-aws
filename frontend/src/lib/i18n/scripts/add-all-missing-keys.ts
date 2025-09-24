#!/usr/bin/env tsx

/**
 * Script pour ajouter automatiquement toutes les clés de traduction manquantes
 * 
 * Ce script analyse les clés manquantes détectées par find-missing et les ajoute automatiquement
 * avec des traductions par défaut intelligentes basées sur les noms de clés.
 * 
 * Usage:
 *   npm run i18n:add-all-missing [options]
 * 
 * Options:
 *   --dry-run          Mode test sans modifications
 *   --verbose          Affichage détaillé
 *   --batch-size=N     Nombre de clés par lot (défaut: 10)
 *   --delay=N          Délai en ms entre chaque clé (défaut: 1000)
 *   --no-confirm       Pas de demande de confirmation
 */

import { Command } from 'commander';
import { execSync } from 'child_process';
import { createInterface } from 'readline';

// Types
interface ProcessingStats {
  total: number;
  success: number;
  failure: number;
  skipped: number;
}

interface TranslationPair {
  french: string;
  english: string;
}

interface ProcessingOptions {
  dryRun: boolean;
  verbose: boolean;
  batchSize: number;
  delay: number;
  noConfirm: boolean;
}

/**
 * Dictionnaire de traductions communes
 */
const COMMON_TRANSLATIONS: Record<string, TranslationPair> = {
  // Navigation
  dashboard: { french: "Tableau de bord", english: "Dashboard" },
  navigation: { french: "Navigation", english: "Navigation" },
  breadcrumbs: { french: "Fil d'Ariane", english: "Breadcrumbs" },
  menu: { french: "Menu", english: "Menu" },
  profile: { french: "Profil", english: "Profile" },
  settings: { french: "Paramètres", english: "Settings" },

  // Actions communes
  create: { french: "Créer", english: "Create" },
  edit: { french: "Modifier", english: "Edit" },
  delete: { french: "Supprimer", english: "Delete" },
  save: { french: "Enregistrer", english: "Save" },
  cancel: { french: "Annuler", english: "Cancel" },
  submit: { french: "Soumettre", english: "Submit" },
  close: { french: "Fermer", english: "Close" },
  open: { french: "Ouvrir", english: "Open" },
  refresh: { french: "Actualiser", english: "Refresh" },
  retry: { french: "Réessayer", english: "Retry" },
  back: { french: "Retour", english: "Back" },
  next: { french: "Suivant", english: "Next" },
  previous: { french: "Précédent", english: "Previous" },

  // États
  loading: { french: "Chargement...", english: "Loading..." },
  error: { french: "Erreur", english: "Error" },
  success: { french: "Succès", english: "Success" },
  warning: { french: "Avertissement", english: "Warning" },
  info: { french: "Information", english: "Information" },

  // Éléments UI
  title: { french: "Titre", english: "Title" },
  subtitle: { french: "Sous-titre", english: "Subtitle" },
  description: { french: "Description", english: "Description" },
  list: { french: "Liste", english: "List" },
  card: { french: "Carte", english: "Card" },
  detail: { french: "Détail", english: "Detail" },
  form: { french: "Formulaire", english: "Form" },

  // Domaines métier
  businessPlans: { french: "Plans d'affaires", english: "Business Plans" },
  customerReferences: { french: "Références clients", english: "Customer References" },
  packagedOfferings: { french: "Offres packagées", english: "Packaged Offerings" },
  enterprise: { french: "Entreprise", english: "Enterprise" },
  matrix: { french: "Matrice", english: "Matrix" },
  roadmap: { french: "Feuille de route", english: "Roadmap" },
  swot: { french: "SWOT", english: "SWOT" },
  cvp: { french: "CVP", english: "CVP" },
  narrative: { french: "Narrative", english: "Narrative" },
  workingBackwards: { french: "Working Backwards", english: "Working Backwards" },
  apnDesignations: { french: "Désignations APN", english: "APN Designations" },
  solutionMatrix: { french: "Matrice de solutions", english: "Solution Matrix" },
  examples: { french: "Exemples", english: "Examples" },
  auth: { french: "Authentification", english: "Authentication" },

  // Sections communes
  actions: { french: "Actions", english: "Actions" },
  messages: { french: "Messages", english: "Messages" },
  states: { french: "États", english: "States" },
  forms: { french: "Formulaires", english: "Forms" },
  general: { french: "Général", english: "General" },
  labels: { french: "Libellés", english: "Labels" },
  placeholders: { french: "Textes d'aide", english: "Placeholders" },
  validation: { french: "Validation", english: "Validation" },

  // Mots courants
  name: { french: "Nom", english: "Name" },
  email: { french: "Email", english: "Email" },
  phone: { french: "Téléphone", english: "Phone" },
  address: { french: "Adresse", english: "Address" },
  company: { french: "Entreprise", english: "Company" },
  project: { french: "Projet", english: "Project" },
  client: { french: "Client", english: "Client" },
  service: { french: "Service", english: "Service" },
  product: { french: "Produit", english: "Product" },
  solution: { french: "Solution", english: "Solution" }
};/**
 * C
onvertit une clé en texte lisible français
 */
function convertToFrench(key: string): string {
  // Extraire le dernier segment de la clé
  const segments = key.split('.');
  const lastSegment = segments[segments.length - 1];

  // Chercher une traduction directe
  if (COMMON_TRANSLATIONS[lastSegment]) {
    return COMMON_TRANSLATIONS[lastSegment].french;
  }

  // Conversion basique : camelCase vers texte lisible
  let readable = lastSegment.replace(/([A-Z])/g, ' $1').trim();
  readable = readable.charAt(0).toUpperCase() + readable.slice(1).toLowerCase();

  return readable;
}

/**
 * Convertit une clé en texte lisible anglais
 */
function convertToEnglish(key: string): string {
  // Extraire le dernier segment de la clé
  const segments = key.split('.');
  const lastSegment = segments[segments.length - 1];

  // Chercher une traduction directe
  if (COMMON_TRANSLATIONS[lastSegment]) {
    return COMMON_TRANSLATIONS[lastSegment].english;
  }

  // Conversion basique : camelCase vers texte lisible
  let readable = lastSegment.replace(/([A-Z])/g, ' $1').trim();
  readable = readable.charAt(0).toUpperCase() + readable.slice(1).toLowerCase();

  return readable;
}

/**
 * Normalise une clé au format domains.* et nettoie les caractères invalides
 */
function normalizeKey(key: string): string {
  // Nettoyer la clé des caractères invalides
  let cleanKey = key
    .replace(/[^a-zA-Z0-9.]/g, '') // Supprimer tous les caractères non alphanumériques sauf les points
    .replace(/\.+/g, '.') // Remplacer les points multiples par un seul point
    .replace(/^\.+|\.+$/g, ''); // Supprimer les points en début et fin

  // Si la clé est vide après nettoyage, générer une clé par défaut
  if (!cleanKey) {
    cleanKey = 'invalidKey';
  }

  // Si la clé commence déjà par domains., la retourner telle quelle
  if (cleanKey.startsWith('domains.')) {
    return cleanKey;
  }

  // Mapper les préfixes connus vers le format domains.*
  const prefixMappings: Record<string, string> = {
    'navigation.': 'domains.navigation.',
    'common.': 'domains.common.',
    'states.': 'domains.common.states.',
    'forms.': 'domains.common.forms.',
    'examples.': 'domains.examples.',
    'dashboard.': 'domains.dashboard.',
    'auth.': 'domains.auth.',
  };

  for (const [prefix, replacement] of Object.entries(prefixMappings)) {
    if (cleanKey.startsWith(prefix)) {
      return cleanKey.replace(prefix, replacement);
    }
  }

  // Si aucun mapping trouvé, ajouter domains.common. par défaut
  return `domains.common.${cleanKey}`;
}

/**
 * Valide si une clé est dans un format acceptable
 */
function isValidKeyFormat(key: string): boolean {
  // Une clé valide doit :
  // - Commencer par domains.
  // - Avoir au moins 3 segments (domains.domain.key)
  // - Ne contenir que des lettres, chiffres et points
  // - Ne pas avoir de points consécutifs
  // - Ne pas commencer ou finir par un point

  if (!key.startsWith('domains.')) {
    return false;
  }

  const segments = key.split('.');
  if (segments.length < 3) {
    return false;
  }

  // Vérifier que chaque segment n'est pas vide
  for (const segment of segments) {
    if (!segment || segment.length === 0) {
      return false;
    }

    // Vérifier que le segment ne contient que des caractères valides
    if (!/^[a-zA-Z0-9]+$/.test(segment)) {
      return false;
    }
  }

  return true;
}

/**
 * Détecte si une clé contient des caractères vraiment invalides pour JSON
 * Note: Les clés JSON peuvent contenir des lettres accentuées, c'est valide
 */
function hasInvalidJsonCharacters(key: string): boolean {
  // Seuls les caractères vraiment problématiques pour JSON
  return /\s/.test(key) || // espaces
         /[:;,!?@#$%^&*()+=\[\]{}|\\<>\/~`"']/.test(key) || // caractères spéciaux vraiment problématiques
         key.includes('${') || // variables template
         key.includes('undefined') || // valeurs undefined
         key.includes('null') || // valeurs null
         key.length === 0; // clé vide
}

/**
 * Génère une clé JSON valide à partir d'une clé invalide
 */
function generateValidJsonKey(invalidKey: string): string {
  let validKey = invalidKey
    // Supprimer les accents et caractères spéciaux français
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Supprimer les diacritiques
    // Remplacer les espaces et caractères spéciaux par des underscores
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    // Supprimer les underscores multiples
    .replace(/_+/g, '_')
    // Supprimer les underscores en début et fin
    .replace(/^_+|_+$/g, '')
    // Convertir en camelCase pour une meilleure lisibilité
    .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());

  // Si la clé est vide après nettoyage, générer une clé par défaut
  if (!validKey) {
    validKey = 'invalidKey';
  }

  // S'assurer que la clé commence par une lettre
  if (!/^[a-zA-Z]/.test(validKey)) {
    validKey = 'key' + validKey;
  }

  return validKey;
}

/**
 * Trouve tous les fichiers qui utilisent une clé spécifique
 */
async function findFilesUsingKey(key: string): Promise<string[]> {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const files: string[] = [];
    const searchDirs = ['src'];
    const extensions = ['.ts', '.js', '.svelte'];
    
    async function searchInDirectory(dir: string): Promise<void> {
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          
          if (entry.isDirectory()) {
            // Ignorer node_modules et autres dossiers système
            if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
              await searchInDirectory(fullPath);
            }
          } else if (entry.isFile()) {
            const ext = path.extname(entry.name);
            if (extensions.includes(ext)) {
              try {
                const content = await fs.readFile(fullPath, 'utf-8');
                if (content.includes(key)) {
                  files.push(fullPath);
                }
              } catch (readError) {
                // Ignorer les erreurs de lecture de fichier
              }
            }
          }
        }
      } catch (dirError) {
        // Ignorer les erreurs de lecture de dossier
      }
    }
    
    for (const searchDir of searchDirs) {
      if (await fs.access(searchDir).then(() => true).catch(() => false)) {
        await searchInDirectory(searchDir);
      }
    }
    
    return files;
  } catch (error: any) {
    console.warn(`  ⚠️ Recherche de fichiers échouée: ${error.message}`);
    return [];
  }
}

/**
 * Remplace toutes les occurrences d'une clé dans les fichiers
 */
async function replaceKeyInFiles(oldKey: string, newKey: string, files: string[], options: ProcessingOptions): Promise<boolean> {
  if (files.length === 0) {
    return true;
  }

  let replacementCount = 0;

  for (const file of files) {
    try {
      if (options.dryRun) {
        console.log(`    [DRY-RUN] Remplacement dans ${file}: "${oldKey}" → "${newKey}"`);
        replacementCount++;
        continue;
      }

      const fs = await import('fs/promises');
      const content = await fs.readFile(file, 'utf-8');
      
      // Remplacer toutes les occurrences de l'ancienne clé de manière sécurisée
      const escapedOldKey = oldKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const updatedContent = content.replace(new RegExp(escapedOldKey, 'g'), newKey);

      if (content !== updatedContent) {
        await fs.writeFile(file, updatedContent, 'utf-8');
        replacementCount++;
        
        if (options.verbose) {
          console.log(`    ✅ Remplacé dans ${file}`);
        }
      }
    } catch (error: any) {
      console.warn(`    ⚠️ Erreur lors du remplacement dans ${file}: ${error.message}`);
    }
  }

  if (replacementCount > 0) {
    console.log(`    📝 ${replacementCount} fichier(s) mis à jour`);
  }

  return replacementCount > 0;
}

/**
 * Gère une clé avec des caractères JSON invalides
 */
async function handleInvalidJsonKey(
  originalKey: string,
  french: string,
  english: string,
  options: ProcessingOptions
): Promise<boolean> {
  console.log(`  🔧 Gestion clé JSON invalide: ${originalKey}`);

  // Générer une clé valide
  const keyParts = originalKey.split('.');
  const lastPart = keyParts[keyParts.length - 1];
  const validLastPart = generateValidJsonKey(lastPart);
  const newKey = keyParts.slice(0, -1).concat(validLastPart).join('.');

  console.log(`    🔄 Nouvelle clé générée: ${newKey}`);

  if (options.dryRun) {
    console.log(`    [DRY-RUN] Ajout de la nouvelle clé: "${newKey}"`);
    return true;
  }

  try {
    // Simplement ajouter la nouvelle clé sans chercher les fichiers
    // (pour éviter les problèmes avec ripgrep sur Windows)
    const success = await addTranslationKey(newKey, french, english, options);
    
    if (success) {
      console.log(`    ✅ Clé corrigée et ajoutée: ${newKey}`);
      console.log(`    � TNote: Vous devrez manuellement remplacer "${originalKey}" par "${newKey}" dans vos fichiers`);
      return true;
    } else {
      console.log(`    ❌ Échec de l'ajout de la nouvelle clé: ${newKey}`);
      return false;
    }
  } catch (error: any) {
    console.log(`    ❌ Erreur lors de la gestion de la clé invalide: ${error.message}`);
    return false;
  }
}

/**
 * Ajoute une clé de traduction avec gestion des clés existantes et invalides
 */
async function addTranslationKey(
  key: string,
  french: string,
  english: string,
  options: ProcessingOptions
): Promise<boolean> {
  // Vérifier si la clé contient des caractères JSON invalides
  if (hasInvalidJsonCharacters(key)) {
    return await handleInvalidJsonKey(key, french, english, options);
  }

  if (options.dryRun) {
    console.log(`  [DRY-RUN] npm run i18n:add "${key}" "${french}" "${english}"`);
    return true;
  }

  try {
    const command = `npm run i18n:add "${key}" "${french}" "${english}"`;

    if (options.verbose) {
      console.log(`  🔄 Exécution: ${command}`);
    }

    execSync(command, {
      stdio: options.verbose ? 'inherit' : 'pipe',
      cwd: process.cwd()
    });

    console.log(`  ✅ Ajouté: ${key}`);
    return true;
  } catch (error: any) {
    // Gérer le cas où la clé existe partiellement
    if (error.message.includes('La clé existe déjà dans au moins une langue')) {
      return await handlePartiallyExistingKey(key, french, english, options);
    } else if (error.message.includes('Format de clé invalide') || 
               error.message.includes('Structure invalide')) {
      // Si c'est un problème de format, essayer de corriger la clé
      return await handleInvalidJsonKey(key, french, english, options);
    } else {
      console.log(`  ❌ Échec: ${key} - ${error.message}`);
      return false;
    }
  }
}

/**
 * Gère une clé qui existe partiellement (dans une langue mais pas l'autre)
 */
async function handlePartiallyExistingKey(
  key: string,
  french: string,
  english: string,
  options: ProcessingOptions
): Promise<boolean> {
  try {
    if (options.verbose) {
      console.log(`  🔄 Gestion clé existante: ${key}`);
    }

    // Récupérer les traductions existantes
    const existingTranslations = await getExistingTranslations(key);

    if (existingTranslations.french && !existingTranslations.english) {
      // La clé existe en français, ajouter la traduction anglaise
      const translatedEnglish = translateToEnglish(existingTranslations.french);
      const updateCommand = `npm run i18n:update "${key}" "${existingTranslations.french}" "${translatedEnglish}"`;

      if (options.verbose) {
        console.log(`  🔄 Mise à jour avec traduction anglaise: ${updateCommand}`);
      }

      execSync(updateCommand, {
        stdio: options.verbose ? 'inherit' : 'pipe',
        cwd: process.cwd()
      });

      console.log(`  ✅ Mis à jour (FR→EN): ${key}`);
      return true;

    } else if (existingTranslations.english && !existingTranslations.french) {
      // La clé existe en anglais, ajouter la traduction française
      const translatedFrench = translateToFrench(existingTranslations.english);
      const updateCommand = `npm run i18n:update "${key}" "${translatedFrench}" "${existingTranslations.english}"`;

      if (options.verbose) {
        console.log(`  🔄 Mise à jour avec traduction française: ${updateCommand}`);
      }

      execSync(updateCommand, {
        stdio: options.verbose ? 'inherit' : 'pipe',
        cwd: process.cwd()
      });

      console.log(`  ✅ Mis à jour (EN→FR): ${key}`);
      return true;

    } else if (existingTranslations.french && existingTranslations.english) {
      // La clé existe dans les deux langues, c'est un succès
      console.log(`  ✅ Déjà complet: ${key}`);
      return true;

    } else {
      // Cas imprévu, essayer d'ajouter normalement avec --force
      const forceCommand = `npm run i18n:add "${key}" "${french}" "${english}" --force`;

      if (options.verbose) {
        console.log(`  🔄 Tentative avec --force: ${forceCommand}`);
      }

      try {
        execSync(forceCommand, {
          stdio: options.verbose ? 'inherit' : 'pipe',
          cwd: process.cwd()
        });
        console.log(`  ✅ Ajouté (force): ${key}`);
        return true;
      } catch (forceError: any) {
        console.log(`  ❌ Échec même avec --force: ${key} - ${forceError.message}`);
        return false;
      }
    }
  } catch (error: any) {
    console.log(`  ❌ Erreur lors de la gestion de la clé existante: ${key} - ${error.message}`);
    return false;
  }
}

/**
 * Récupère les traductions existantes pour une clé
 */
async function getExistingTranslations(key: string): Promise<{ french?: string; english?: string }> {
  const result: { french?: string; english?: string } = {};

  try {
    // Extraire le domaine de la clé
    const keyParts = key.split('.');
    if (keyParts.length < 3 || keyParts[0] !== 'domains') {
      throw new Error(`Format de clé invalide: ${key}`);
    }

    const domain = keyParts[1];
    const keyPath = keyParts.slice(2); // Enlever 'domains.domain'

    // Charger les fichiers de traduction
    const fs = await import('fs/promises');
    const path = await import('path');

    const localesPath = path.join(process.cwd(), 'src', 'lib', 'i18n', 'locales');
    const frenchFile = path.join(localesPath, 'fr', `${domain}.json`);
    const englishFile = path.join(localesPath, 'en', `${domain}.json`);

    // Vérifier la traduction française
    try {
      const frenchContent = JSON.parse(await fs.readFile(frenchFile, 'utf-8'));
      const frenchValue = getNestedValue(frenchContent, keyPath);
      if (frenchValue) {
        result.french = frenchValue;
      }
    } catch (error) {
      // Fichier français n'existe pas ou erreur de lecture
    }

    // Vérifier la traduction anglaise
    try {
      const englishContent = JSON.parse(await fs.readFile(englishFile, 'utf-8'));
      const englishValue = getNestedValue(englishContent, keyPath);
      if (englishValue) {
        result.english = englishValue;
      }
    } catch (error) {
      // Fichier anglais n'existe pas ou erreur de lecture
    }

  } catch (error: any) {
    console.warn(`Erreur lors de la récupération des traductions existantes pour ${key}:`, error.message);
  }

  return result;
}

/**
 * Récupère une valeur imbriquée dans un objet
 */
function getNestedValue(obj: any, path: string[]): string | undefined {
  let current = obj;
  for (const key of path) {
    if (current && typeof current === 'object' && key in current) {
      current = current[key];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Traduit un texte français vers l'anglais
 */
function translateToEnglish(frenchText: string): string {
  // Dictionnaire de traductions communes FR → EN
  const translations: Record<string, string> = {
    // Actions
    'Créer': 'Create',
    'Modifier': 'Edit',
    'Supprimer': 'Delete',
    'Enregistrer': 'Save',
    'Annuler': 'Cancel',
    'Valider': 'Validate',
    'Confirmer': 'Confirm',
    'Ajouter': 'Add',
    'Retour': 'Back',
    'Suivant': 'Next',
    'Précédent': 'Previous',
    'Fermer': 'Close',
    'Ouvrir': 'Open',

    // États
    'Chargement': 'Loading',
    'Erreur': 'Error',
    'Succès': 'Success',
    'En cours': 'In progress',
    'Terminé': 'Completed',
    'Annulé': 'Cancelled',

    // Éléments communs
    'Titre': 'Title',
    'Description': 'Description',
    'Nom': 'Name',
    'Date': 'Date',
    'Statut': 'Status',
    'Type': 'Type',
    'Catégorie': 'Category',
    'Détails': 'Details',
    'Informations': 'Information',
    'Configuration': 'Configuration',
    'Paramètres': 'Settings',

    // Messages
    'Aucun résultat': 'No results',
    'Aucun élément': 'No items',
    'Élément introuvable': 'Item not found',
    'Opération réussie': 'Operation successful',
    'Opération échouée': 'Operation failed',

    // Questions/Confirmations
    'Êtes-vous sûr': 'Are you sure',
    'Voulez-vous': 'Do you want',
    'Confirmer la suppression': 'Confirm deletion',
    'Impossible de': 'Unable to',
    'Veuillez': 'Please',

    // Métier spécifique
    'Business Plan': 'Business Plan',
    'Référence Client': 'Customer Reference',
    'Roadmap': 'Roadmap',
    'Narrative': 'Narrative',
    'SWOT': 'SWOT',
    'Matrice': 'Matrix',
    'Analyse': 'Analysis',
    'Jalon': 'Milestone',
    'Activité': 'Activity',
    'Chantier': 'Workstream',
    'Liaison': 'Link',
    'Gamme de services': 'Service portfolio'
  };

  // Chercher une traduction exacte
  if (translations[frenchText]) {
    return translations[frenchText];
  }

  // Traductions par mots-clés
  let translated = frenchText;
  for (const [french, english] of Object.entries(translations)) {
    const regex = new RegExp(`\\b${french}\\b`, 'gi');
    translated = translated.replace(regex, english);
  }

  return translated;
}

/**
 * Traduit un texte anglais vers le français
 */
function translateToFrench(englishText: string): string {
  // Dictionnaire de traductions communes EN → FR
  const translations: Record<string, string> = {
    // Actions
    'Create': 'Créer',
    'Edit': 'Modifier',
    'Delete': 'Supprimer',
    'Save': 'Enregistrer',
    'Cancel': 'Annuler',
    'Validate': 'Valider',
    'Confirm': 'Confirmer',
    'Add': 'Ajouter',
    'Back': 'Retour',
    'Next': 'Suivant',
    'Previous': 'Précédent',
    'Close': 'Fermer',
    'Open': 'Ouvrir',

    // États
    'Loading': 'Chargement',
    'Error': 'Erreur',
    'Success': 'Succès',
    'In progress': 'En cours',
    'Completed': 'Terminé',
    'Cancelled': 'Annulé',

    // Éléments communs
    'Title': 'Titre',
    'Description': 'Description',
    'Name': 'Nom',
    'Date': 'Date',
    'Status': 'Statut',
    'Type': 'Type',
    'Category': 'Catégorie',
    'Details': 'Détails',
    'Information': 'Informations',
    'Configuration': 'Configuration',
    'Settings': 'Paramètres',

    // Messages
    'No results': 'Aucun résultat',
    'No items': 'Aucun élément',
    'Item not found': 'Élément introuvable',
    'Operation successful': 'Opération réussie',
    'Operation failed': 'Opération échouée',

    // Questions/Confirmations
    'Are you sure': 'Êtes-vous sûr',
    'Do you want': 'Voulez-vous',
    'Confirm deletion': 'Confirmer la suppression',
    'Unable to': 'Impossible de',
    'Please': 'Veuillez',

    // Métier spécifique
    'Business Plan': 'Business Plan',
    'Customer Reference': 'Référence Client',
    'Roadmap': 'Roadmap',
    'Narrative': 'Narrative',
    'SWOT': 'SWOT',
    'Matrix': 'Matrice',
    'Analysis': 'Analyse',
    'Milestone': 'Jalon',
    'Activity': 'Activité',
    'Workstream': 'Chantier',
    'Link': 'Liaison',
    'Service portfolio': 'Gamme de services'
  };

  // Chercher une traduction exacte
  if (translations[englishText]) {
    return translations[englishText];
  }

  // Traductions par mots-clés
  let translated = englishText;
  for (const [english, french] of Object.entries(translations)) {
    const regex = new RegExp(`\\b${english}\\b`, 'gi');
    translated = translated.replace(regex, french);
  }

  return translated;
}

/**
 * Extrait les clés manquantes de la sortie de find-missing
 */
function extractMissingKeys(): string[] {
  try {
    console.log('🔍 Détection des clés manquantes...');

    // Exécuter find-missing et capturer la sortie
    const output = execSync('npm run i18n:find-missing', {
      encoding: 'utf-8',
      stdio: 'pipe'
    });

    const missingKeys: string[] = [];
    const invalidKeys: string[] = [];
    const lines = output.split('\n');

    for (const line of lines) {
      const match = line.match(/^\s*❌\s+(.+)$/);
      if (match) {
        const rawKey = match[1].trim();

        // Ignorer les clés de test et variables
        if (rawKey.match(/^\$\{/) ||
          rawKey === 'key' ||
          rawKey.match(/^myComponent\./) ||
          rawKey.length === 0 ||
          rawKey.includes('${') ||
          rawKey.includes('undefined') ||
          rawKey.includes('null')) {
          continue;
        }

        const normalizedKey = normalizeKey(rawKey);

        // Vérifier si la clé normalisée est valide
        if (isValidKeyFormat(normalizedKey)) {
          missingKeys.push(normalizedKey);
        } else {
          // Garder les clés invalides pour traitement spécial
          invalidKeys.push(rawKey);
        }
      }
    }

    // Ajouter les clés invalides (elles seront traitées par handleInvalidJsonKey)
    const allKeys = [...missingKeys, ...invalidKeys];

    if (invalidKeys.length > 0) {
      console.log(`⚠️ Détecté ${invalidKeys.length} clé(s) avec format invalide qui seront corrigées automatiquement`);
    }

    // Supprimer les doublons et trier
    return [...new Set(allKeys)].sort();
  } catch (error: any) {
    // find-missing retourne exit code 1 quand il trouve des clés manquantes
    if (error.status === 1 && error.stdout) {
      const missingKeys: string[] = [];
      const invalidKeys: string[] = [];
      const lines = error.stdout.split('\n');

      for (const line of lines) {
        const match = line.match(/^\s*❌\s+(.+)$/);
        if (match) {
          const rawKey = match[1].trim();

          // Ignorer les clés de test et variables
          if (rawKey.match(/^\$\{/) ||
            rawKey === 'key' ||
            rawKey.match(/^myComponent\./) ||
            rawKey.length === 0 ||
            rawKey.includes('${') ||
            rawKey.includes('undefined') ||
            rawKey.includes('null')) {
            continue;
          }

          const normalizedKey = normalizeKey(rawKey);

          if (isValidKeyFormat(normalizedKey)) {
            missingKeys.push(normalizedKey);
          } else {
            invalidKeys.push(rawKey);
          }
        }
      }

      const allKeys = [...missingKeys, ...invalidKeys];

      if (invalidKeys.length > 0) {
        console.log(`⚠️ Détecté ${invalidKeys.length} clé(s) avec format invalide qui seront corrigées automatiquement`);
      }

      return [...new Set(allKeys)].sort();
    }

    throw new Error(`Erreur lors de l'exécution de find-missing: ${error.message}`);
  }
}

/**
 * Demande confirmation à l'utilisateur
 */
async function askConfirmation(message: string): Promise<boolean> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(message, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}

/**
 * Affiche une barre de progression
 */
function showProgress(current: number, total: number, key: string = ''): void {
  const percentage = Math.round((current / total) * 100);
  const progressBar = '█'.repeat(Math.floor(percentage / 2)) + '░'.repeat(50 - Math.floor(percentage / 2));
  const keyDisplay = key ? ` - ${key.substring(0, 40)}${key.length > 40 ? '...' : ''}` : '';

  process.stdout.write(`\r  [${progressBar}] ${percentage}% (${current}/${total})${keyDisplay}`);

  if (current === total) {
    process.stdout.write('\n');
  }
}/**
 *
 Fonction principale de traitement
 */
async function processAllMissingKeys(options: ProcessingOptions): Promise<void> {
  console.log('🚀 Script d\'ajout automatique des clés de traduction manquantes');
  console.log('='.repeat(65));

  if (options.dryRun) {
    console.log('⚠️  MODE DRY-RUN ACTIVÉ - Aucune clé ne sera créée\n');
  }

  // Extraire les clés manquantes
  const missingKeys = extractMissingKeys();

  console.log(`📊 Trouvé ${missingKeys.length} clés manquantes uniques`);

  if (missingKeys.length === 0) {
    console.log('✅ Aucune clé manquante détectée !');
    return;
  }

  // Afficher un échantillon des clés
  console.log('\n📋 Échantillon des clés à ajouter:');
  const sample = missingKeys.slice(0, 10);
  for (const key of sample) {
    const french = convertToFrench(key);
    const english = convertToEnglish(key);
    console.log(`  • ${key} -> FR: '${french}' | EN: '${english}'`);
  }

  if (missingKeys.length > 10) {
    console.log(`  ... et ${missingKeys.length - 10} autres clés`);
  }

  // Demander confirmation si pas en mode dry-run et pas --no-confirm
  if (!options.dryRun && !options.noConfirm) {
    const confirmed = await askConfirmation('\n⚠️  Voulez-vous continuer et ajouter toutes ces clés ? (y/N): ');
    if (!confirmed) {
      console.log('❌ Opération annulée par l\'utilisateur');
      return;
    }
  }

  // Initialiser les statistiques
  const stats: ProcessingStats = {
    total: missingKeys.length,
    success: 0,
    failure: 0,
    skipped: 0
  };

  console.log('\n🚀 Début du traitement...');

  // Traitement par lots
  for (let i = 0; i < missingKeys.length; i += options.batchSize) {
    const batchEnd = Math.min(i + options.batchSize, missingKeys.length);
    const batchKeys = missingKeys.slice(i, batchEnd);
    const batchNumber = Math.floor(i / options.batchSize) + 1;
    const totalBatches = Math.ceil(missingKeys.length / options.batchSize);

    console.log(`\n📦 Lot ${batchNumber}/${totalBatches} - Clés ${i + 1} à ${batchEnd} sur ${missingKeys.length}`);

    for (let j = 0; j < batchKeys.length; j++) {
      const key = batchKeys[j]; // La clé est déjà normalisée dans extractMissingKeys
      const french = convertToFrench(key);
      const english = convertToEnglish(key);

      // Afficher le progrès
      showProgress(i + j + 1, missingKeys.length, key);

      const success = await addTranslationKey(key, french, english, options);

      if (success) {
        stats.success++;
      } else {
        stats.failure++;
      }

      // Délai entre les clés pour éviter la surcharge
      if (options.delay > 0 && !options.dryRun && j < batchKeys.length - 1) {
        await new Promise(resolve => setTimeout(resolve, options.delay));
      }
    }

    const batchSuccess = batchKeys.length - (stats.failure - (stats.success - batchKeys.length));
    const batchFailure = stats.failure - (stats.success - batchKeys.length);
    console.log(`  📊 Lot ${batchNumber} terminé - Succès: ${batchSuccess} | Échecs: ${batchFailure}`);

    // Pause entre les lots
    if (batchEnd < missingKeys.length && !options.dryRun) {
      console.log('  ⏸️  Pause de 2 secondes entre les lots...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  // Résumé final
  console.log('\n🎉 Traitement terminé !');
  console.log('='.repeat(65));
  console.log('📊 Résumé:');
  console.log(`  • Total des clés traitées: ${stats.total}`);
  console.log(`  • Succès: ${stats.success}`);
  console.log(`  • Échecs: ${stats.failure}`);
  console.log(`  • Taux de réussite: ${Math.round((stats.success / stats.total) * 100)}%`);

  if (options.dryRun) {
    console.log('\n💡 Pour exécuter réellement, relancez sans --dry-run');
  } else {
    console.log('\n✅ Toutes les clés ont été traitées !');
    console.log('🔄 Vous pouvez maintenant exécuter \'npm run i18n:coverage\' pour vérifier la couverture');
  }
}

/**
 * Configuration CLI
 */
const program = new Command();

program
  .name('i18n-add-all-missing')
  .description('Ajoute automatiquement toutes les clés de traduction manquantes')
  .option('--dry-run', 'Mode test sans modifications', false)
  .option('--verbose', 'Affichage détaillé', false)
  .option('--batch-size <number>', 'Nombre de clés par lot', '10')
  .option('--delay <number>', 'Délai en ms entre chaque clé', '1000')
  .option('--no-confirm', 'Pas de demande de confirmation', false)
  .action(async (options) => {
    try {
      const processingOptions: ProcessingOptions = {
        dryRun: options.dryRun,
        verbose: options.verbose,
        batchSize: parseInt(options.batchSize),
        delay: parseInt(options.delay),
        noConfirm: !options.confirm
      };

      await processAllMissingKeys(processingOptions);
    } catch (error: any) {
      console.error('❌ Erreur fatale:', error.message);
      if (options.verbose) {
        console.error(error.stack);
      }
      process.exit(1);
    }
  });

// Exécuter si appelé directement
if (process.argv[1] && (import.meta.url.endsWith(process.argv[1]) || process.argv[1].endsWith('add-all-missing-keys.ts'))) {
  program.parse();
}