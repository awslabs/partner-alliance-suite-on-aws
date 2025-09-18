#!/usr/bin/env node

/**
 * Script de compression des fichiers de traduction pour la production
 * Optimise les fichiers JSON de traduction pour réduire la taille des bundles
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';
import { t } from '$lib/utils/temp-i18n';
import {
  compressTranslations, 
  generateCompressionReport,
  type CompressionOptions 

} from '../compression';

/**
 * Configuration du script
 */
interface ScriptConfig {
  /** Répertoire source des traductions */
  sourceDir: string;
  /** Répertoire de sortie pour les fichiers compressés */
  outputDir: string;
  /** Options de compression */
  compressionOptions: CompressionOptions;
  /** Générer un rapport de compression */
  generateReport: boolean;
  /** Mode verbose */
  verbose: boolean;
}

/**
 * Configuration par défaut
 */
const DEFAULT_CONFIG: ScriptConfig = {
  sourceDir: './src/lib/i18n/locales',
  outputDir: './src/lib/i18n/locales/compressed',
  compressionOptions: {
    removeComments: true,
    removeMetadata: false,
    minifyStrings: true,
    removeEmptyKeys: true,
    compressKeys: false
  },
  generateReport: true,
  verbose: false
};

/**
 * Lit récursivement tous les fichiers JSON d'un répertoire
 */
function readTranslationFiles(dir: string): Record<string, any> {
  const files: Record<string, any> = {};

  function readDir(...args: any[]): any {
    const items = readdirSync(currentDir);

    for (const item of items) {
      const fullPath = join(currentDir, item);
      const stat = statSync(fullPath);

      if (stat.isDirectory()) {
        readDir(fullPath, prefix ? `${prefix}/${item}` : item);
      } else if (extname(item) === '.json') {
        const key = prefix ? `${prefix}/${item}` : item;
        try {
          const content = JSON.parse(readFileSync(fullPath, 'utf-8'));
          files[key] = content;
        } catch (error) {
          console.error(`❌ Erreur lecture ${fullPath}:`, error);
        }
      }
    }
  }

  readDir(dir);
  return files;
}

/**
 * Écrit les fichiers compressés
 */
function writeCompressedFiles(
  files: Record<string, any>,
  outputDir: string,
  verbose: boolean
): void {
  // Créer le répertoire de sortie s'il n'existe pas
  try {
    const { mkdirSync } = require('fs');
    mkdirSync(outputDir, { recursive: true });
  } catch (error) {
    // Le répertoire existe déjà
  }

  for (const [filename, content] of Object.entries(files)) {
    const outputPath = join(outputDir, filename);
    
    // Créer les sous-répertoires si nécessaire
    const dir = outputPath.substring(0, outputPath.lastIndexOf('/'));
    if (dir !== outputDir) {
      try {
        const { mkdirSync } = require('fs');
        mkdirSync(dir, { recursive: true });
      } catch (error) {
        // Le répertoire existe déjà
      }
    }

    try {
      writeFileSync(outputPath, JSON.stringify(content, null, 0));
      if (verbose) {
        console.log(`✅ Écrit: ${outputPath}`);
      }
    } catch (error) {
      console.error(`❌ Erreur écriture ${outputPath}:`, error);
    }
  }
}

/**
 * Formate la taille en bytes
 */
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Affiche le rapport de compression
 */
function displayReport(
  originalFiles: Record<string, any>,
  compressedFiles: Record<string, any>,
  options: CompressionOptions
): void {
  console.log('\n📊 RAPPORT DE COMPRESSION');
  console.log('========================');

  const report = generateCompressionReport(originalFiles, options);

  // Résumé
  console.log('\n📈 Résumé:');
  console.log(`   Fichiers traités: ${report.summary.totalFiles}`);
  console.log(`   Taille originale: ${formatBytes(report.summary.totalOriginalSize)}`);
  console.log(`   Taille compressée: ${formatBytes(report.summary.totalCompressedSize)}`);
  console.log(`   Économie moyenne: ${report.summary.averageSavings.toFixed(1)}%`);
  console.log(`   Meilleure compression: ${report.summary.bestCompression.file} (${report.summary.bestCompression.savings.toFixed(1)}%)`);
  console.log(`   Moins bonne compression: ${report.summary.worstCompression.file} (${report.summary.worstCompression.savings.toFixed(1)}%)`);

  // Détails par fichier
  console.log('\n📋 Détails par fichier:');
  report.details
    .sort((a, b) => b.savings - a.savings)
    .forEach(detail => {
      console.log(`   ${detail.file}:`);
      console.log(`     ${formatBytes(detail.originalSize)} → ${formatBytes(detail.compressedSize)} (${detail.savings.toFixed(1)}%)`);
      if (detail.techniques.length > 0) {
        console.log(`     Techniques: ${detail.techniques.join(', ')}`);
      }
    });

  // Recommandations
  if (report.recommendations.length > 0) {
    console.log('\n💡 Recommandations:');
    report.recommendations.forEach(rec => {
      console.log(`   • ${rec}`);
    });
  }
}

/**
 * Fonction principale
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const config = { ...DEFAULT_CONFIG };

  // Parser les arguments
  for (let i: number = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '--source':
        config.sourceDir = args[++i];
        break;
      case '--output':
        config.outputDir = args[++i];
        break;
      case '--no-comments':
        config.compressionOptions.removeComments = false;
        break;
      case '--remove-metadata':
        config.compressionOptions.removeMetadata = true;
        break;
      case '--no-minify':
        config.compressionOptions.minifyStrings = false;
        break;
      case '--keep-empty':
        config.compressionOptions.removeEmptyKeys = false;
        break;
      case '--compress-keys':
        config.compressionOptions.compressKeys = true;
        break;
      case '--no-report':
        config.generateReport = false;
        break;
      case '--verbose':
        config.verbose = true;
        break;
      case '--help':
        console.log(`
Usage: compress-translations [options]

Options:
  --source <dir>        Répertoire source des traductions (défaut: ${DEFAULT_CONFIG.sourceDir})
  --output <dir>        Répertoire de sortie (défaut: ${DEFAULT_CONFIG.outputDir})
  --no-comments         Ne pas supprimer les commentaires
  --remove-metadata     Supprimer les métadonnées
  --no-minify           Ne pas minifier les chaînes
  --keep-empty          Garder les clés vides
  --compress-keys       Compresser les clés répétitives
  --no-report           Ne pas générer de rapport
  --verbose             Mode verbose
  --help                Afficher cette aide
        `);
        process.exit(0);
        break;
    }
  }

  console.log('🗜️  COMPRESSION DES TRADUCTIONS');
  console.log('================================');
  console.log(`Source: ${config.sourceDir}`);
  console.log(`Sortie: ${config.outputDir}`);

  try {
    // Lire les fichiers source
    console.log('\n📖 Lecture des fichiers source...');
    const originalFiles = readTranslationFiles(config.sourceDir);
    const fileCount = Object.keys(originalFiles).length;
    console.log(`   ${fileCount} fichiers trouvés`);

    if (fileCount === 0) {
      console.log('⚠️  Aucun fichier de traduction trouvé');
      process.exit(1);
    }

    // Compresser les fichiers
    console.log('\n🗜️  Compression en cours...');
    const compressedFiles: Record<string, any> = {};
    
    for (const [filename, content] of Object.entries(originalFiles)) {
      compressedFiles[filename] = compressTranslations(content, config.compressionOptions);
      if (config.verbose) {
        console.log(`   ✅ ${filename}`);
      }
    }

    // Écrire les fichiers compressés
    console.log('\n💾 Écriture des fichiers compressés...');
    writeCompressedFiles(compressedFiles, config.outputDir, config.verbose);

    // Générer le rapport
    if (config.generateReport) {
      displayReport(originalFiles, compressedFiles, config.compressionOptions);
    }

    console.log('\n✅ Compression terminée avec succès!');

  } catch (error) {
    console.error('\n❌ Erreur lors de la compression:', error);
    process.exit(1);
  }
}

// Exécuter le script si appelé directement
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Erreur fatale:', error);
    process.exit(1);
  });
}

export { main as compressTranslations };