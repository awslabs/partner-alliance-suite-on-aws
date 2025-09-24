#!/usr/bin/env tsx

/**
 * Script simplifié pour ajouter automatiquement toutes les clés de traduction manquantes
 * 
 * Usage:
 *   npm run i18n:add-all-missing-simple [--dry-run] [--batch-size=N]
 */

import { execSync } from 'child_process';

// Configuration par défaut
const DEFAULT_CONFIG = {
  dryRun: false,
  batchSize: 10,
  delay: 500, // ms entre chaque clé
  verbose: false
};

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

// Dictionnaire de traductions communes
const COMMON_TRANSLATIONS: Record<string, TranslationPair> = {
  // Actions communes
  create: { french: "Créer", english: "Create" },
  edit: { french: "Modifier", english: "Edit" },
  delete: { french: "Supprimer", english: "Delete" },
  save: { french: "Enregistrer", english: "Save" },
  cancel: { french: "Annuler", english: "Cancel" },
  back: { french: "Retour", english: "Back" },
  next: { french: "Suivant", english: "Next" },
  previous: { french: "Précédent", english: "Previous" },

  // États
  loading: { french: "Chargement...", english: "Loading..." },
  error: { french: "Erreur", english: "Error" },
  success: { french: "Succès", english: "Success" },

  // Éléments UI
  title: { french: "Titre", english: "Title" },
  description: { french: "Description", english: "Description" },
  name: { french: "Nom", english: "Name" },

  // Domaines métier
  businessPlans: { french: "Plans d'affaires", english: "Business Plans" },
  customerReferences: { french: "Références clients", english: "Customer References" },
  auth: { french: "Authentification", english: "Authentication" },
  narrative: { french: "Narrative", english: "Narrative" },
  
  // Mots spécifiques
  etape1: { french: "Étape 1", english: "Step 1" },
  etape2: { french: "Étape 2", english: "Step 2" },
  etape3: { french: "Étape 3", english: "Step 3" },
  etape4: { french: "Étape 4", english: "Step 4" },
  choisirLangue: { french: "Choisir la langue", english: "Choose language" },
  redirectionEnCours: { french: "Redirection en cours...", english: "Redirecting..." },
  seConnecterAvecCognito: { french: "Se connecter avec Cognito", english: "Sign in with Cognito" },
  connectezVousAvecVotreCompteAwsCognito: { french: "Connectez-vous avec votre compte AWS Cognito", english: "Sign in with your AWS Cognito account" },
  aucunNarrativeTrouve: { french: "Aucun narrative trouvé", english: "No narrative found" },
  aucuneAnalyseTrouveePourCetteCvp: { french: "Aucune analyse trouvée pour cette CVP", english: "No analysis found for this CVP" }
};

/**
 * Convertit une clé en texte lisible français
 */
function convertToFrench(key: string): string {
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
 * Normalise une clé au format domains.*
 */
function normalizeKey(key: string): string {
  // Nettoyer la clé
  let cleanKey = key.trim();

  // Si la clé commence déjà par domains., la retourner telle quelle
  if (cleanKey.startsWith('domains.')) {
    return cleanKey;
  }

  // Mapper les préfixes connus
  const prefixMappings: Record<string, string> = {
    'navigation.': 'domains.navigation.',
    'common.': 'domains.common.',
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
  }

  return true;
}

/**
 * Ajoute une clé de traduction
 */
async function addTranslationKey(
  key: string,
  french: string,
  english: string,
  dryRun: boolean = false
): Promise<boolean> {
  if (dryRun) {
    console.log(`  [DRY-RUN] npm run i18n:add "${key}" "${french}" "${english}"`);
    return true;
  }

  try {
    const command = `npm run i18n:add "${key}" "${french}" "${english}"`;
    
    execSync(command, {
      stdio: 'pipe',
      cwd: process.cwd()
    });

    console.log(`  ✅ Ajouté: ${key}`);
    return true;
  } catch (error: any) {
    if (error.message.includes('La clé existe déjà')) {
      console.log(`  ⚠️ Existe déjà: ${key}`);
      return true; // Considérer comme un succès
    } else {
      console.log(`  ❌ Échec: ${key} - ${error.message.split('\n')[0]}`);
      return false;
    }
  }
}

/**
 * Extrait les clés manquantes
 */
function extractMissingKeys(): string[] {
  try {
    console.log('🔍 Détection des clés manquantes...');

    const output = execSync('npm run i18n:find-missing', {
      encoding: 'utf-8',
      stdio: 'pipe'
    });

    return parseKeysFromOutput(output);
  } catch (error: any) {
    // find-missing retourne exit code 1 quand il trouve des clés manquantes
    if (error.status === 1 && error.stdout) {
      return parseKeysFromOutput(error.stdout);
    }
    throw new Error(`Erreur lors de l'exécution de find-missing: ${error.message}`);
  }
}

/**
 * Parse les clés depuis la sortie de find-missing
 */
function parseKeysFromOutput(output: string): string[] {
  const missingKeys: string[] = [];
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

      if (isValidKeyFormat(normalizedKey) && !isProblematicKey(normalizedKey)) {
        missingKeys.push(normalizedKey);
      }
    }
  }

  // Supprimer les doublons et trier
  return [...new Set(missingKeys)].sort();
}

/**
 * Affiche une barre de progression simple
 */
function showProgress(current: number, total: number): void {
  const percentage = Math.round((current / total) * 100);
  const progressBar = '█'.repeat(Math.floor(percentage / 5)) + '░'.repeat(20 - Math.floor(percentage / 5));
  process.stdout.write(`\r  [${progressBar}] ${percentage}% (${current}/${total})`);
  
  if (current === total) {
    process.stdout.write('\n');
  }
}

/**
 * Traite toutes les clés manquantes
 */
async function processAllMissingKeys(
  missingKeys: string[],
  config: typeof DEFAULT_CONFIG
): Promise<ProcessingStats> {
  const stats: ProcessingStats = {
    total: missingKeys.length,
    success: 0,
    failure: 0,
    skipped: 0
  };

  console.log(`\n🚀 Traitement de ${stats.total} clé(s) manquante(s)...`);
  if (config.dryRun) {
    console.log('🧪 MODE TEST - Aucune modification ne sera effectuée');
  }

  for (let i = 0; i < missingKeys.length; i++) {
    const key = missingKeys[i];
    
    showProgress(i + 1, stats.total);

    // Générer les traductions
    const french = convertToFrench(key);
    const english = convertToEnglish(key);

    if (config.verbose) {
      console.log(`\n  🔄 ${key}`);
      console.log(`    FR: ${french}`);
      console.log(`    EN: ${english}`);
    }

    // Ajouter la clé
    const success = await addTranslationKey(key, french, english, config.dryRun);

    if (success) {
      stats.success++;
    } else {
      stats.failure++;
    }

    // Délai entre les clés
    if (i < missingKeys.length - 1 && config.delay > 0) {
      await new Promise(resolve => setTimeout(resolve, config.delay));
    }

    // Pause tous les N éléments
    if ((i + 1) % config.batchSize === 0 && i < missingKeys.length - 1) {
      console.log(`\n⏸️ Pause après ${i + 1} clés...`);
      await new Promise(resolve => setTimeout(resolve, config.delay * 2));
    }
  }

  return stats;
}

/**
 * Affiche le résumé final
 */
function showFinalSummary(stats: ProcessingStats, startTime: number): void {
  const duration = Date.now() - startTime;
  const durationSeconds = Math.round(duration / 1000);

  console.log('\n' + '='.repeat(60));
  console.log('📊 RÉSUMÉ FINAL');
  console.log('='.repeat(60));
  console.log(`✅ Succès: ${stats.success}/${stats.total} (${Math.round((stats.success / stats.total) * 100)}%)`);
  console.log(`❌ Échecs: ${stats.failure}/${stats.total} (${Math.round((stats.failure / stats.total) * 100)}%)`);
  console.log(`⏱️ Durée: ${durationSeconds}s`);

  if (stats.success > 0) {
    console.log('\n🎉 Traductions ajoutées avec succès !');
    console.log('💡 Conseil: Exécutez `npm run i18n:coverage` pour vérifier la cohérence');
  }

  if (stats.failure > 0) {
    console.log('\n⚠️ Certaines clés ont échoué. Vous pouvez relancer le script pour les traiter.');
  }
}

/**
 * Filtre les clés problématiques
 */
function isProblematicKey(key: string): boolean {
  // Clés avec des caractères corrompus ou des formats invalides
  return key.includes('_') || // Clés avec underscore à la fin (corrompues)
         key.includes(':') || // Clés avec deux-points (messages d'erreur)
         key.includes(' ') || // Clés avec espaces
         key.includes('Clés manquantes') || // Messages du script find-missing
         key.includes('trouvées') || // Messages du script
         key.includes('erreurLors') || // Clés corrompues
         key.includes('impossibleDe') || // Clés corrompues
         key.length > 80; // Clés trop longues (probablement corrompues)
}

/**
 * Parse les arguments de ligne de commande
 */
function parseArgs(): typeof DEFAULT_CONFIG {
  const config = { ...DEFAULT_CONFIG };
  const args = process.argv.slice(2);

  for (const arg of args) {
    if (arg === '--dry-run') {
      config.dryRun = true;
    } else if (arg === '--verbose') {
      config.verbose = true;
    } else if (arg.startsWith('--batch-size=')) {
      const size = parseInt(arg.split('=')[1]);
      if (!isNaN(size) && size > 0) {
        config.batchSize = size;
      }
    } else if (arg.startsWith('--delay=')) {
      const delay = parseInt(arg.split('=')[1]);
      if (!isNaN(delay) && delay >= 0) {
        config.delay = delay;
      }
    }
  }

  return config;
}

/**
 * Fonction principale
 */
async function main(): Promise<void> {
  const startTime = Date.now();
  const config = parseArgs();

  try {
    console.log('🚀 Script d\'ajout automatique des clés de traduction manquantes');
    console.log('='.repeat(65));

    // Extraire les clés manquantes
    const missingKeys = extractMissingKeys();

    if (missingKeys.length === 0) {
      console.log('✅ Aucune clé manquante détectée !');
      return;
    }

    console.log(`📋 ${missingKeys.length} clé(s) manquante(s) détectée(s)`);

    // Afficher un échantillon
    console.log('\n📝 Échantillon des clés à traiter:');
    missingKeys.slice(0, 10).forEach((key, index) => {
      const french = convertToFrench(key);
      const english = convertToEnglish(key);
      console.log(`  ${index + 1}. ${key} -> FR: '${french}' | EN: '${english}'`);
    });
    if (missingKeys.length > 10) {
      console.log(`  ... et ${missingKeys.length - 10} autres`);
    }

    // Traiter toutes les clés
    const stats = await processAllMissingKeys(missingKeys, config);

    // Afficher le résumé final
    showFinalSummary(stats, startTime);

    // Suggérer les prochaines étapes
    if (!config.dryRun && stats.success > 0) {
      console.log('\n🔄 Prochaines étapes recommandées:');
      console.log('  1. npm run i18n:coverage - Vérifier la cohérence');
      console.log('  2. npm run i18n:find-missing - Vérifier qu\'il ne reste plus de clés');
    }

  } catch (error: any) {
    console.error('\n❌ Erreur lors du traitement:', error.message);
    process.exit(1);
  }
}

// Exécuter le script
main().catch((error) => {
  console.error('❌ Erreur fatale:', error.message);
  process.exit(1);
});