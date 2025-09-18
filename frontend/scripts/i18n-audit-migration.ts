#!/usr/bin/env node

/**
 * Script d'audit et de nettoyage global pour la migration i18n
 * 
 * Ce script scanne tout le projet pour identifier les fichiers liés à i18n
 * et fournit des outils de classification et de nettoyage sécurisé.
 * 
 * Usage:
 *   npm run i18n:audit-migration
 *   npm run i18n:audit-migration -- --clean
 *   npm run i18n:audit-migration -- --backup-only
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

// Configuration
const CONFIG = {
  projectRoot: process.cwd(),
  backupDir: path.join(process.cwd(), '.i18n-migration-backup'),
  tempI18nFile: 'frontend/src/lib/utils/temp-i18n.ts',
  i18nSystemPath: 'frontend/src/lib/i18n',
  reportFile: 'i18n-audit-report.json',
  logFile: 'i18n-audit.log'
};

// Types pour l'audit
interface FileClassification {
  path: string;
  type: 'temp-i18n-usage' | 'obsolete-doc' | 'obsolete-script' | 'obsolete-report' | 'to-keep' | 'to-migrate';
  reason: string;
  size: number;
  lastModified: Date;
  usageCount?: number;
  keys?: string[];
}

interface AuditReport {
  timestamp: string;
  totalFilesScanned: number;
  classifications: {
    tempI18nUsage: FileClassification[];
    obsoleteDocs: FileClassification[];
    obsoleteScripts: FileClassification[];
    obsoleteReports: FileClassification[];
    toKeep: FileClassification[];
    toMigrate: FileClassification[];
  };
  tempI18nKeys: {
    key: string;
    value: string;
    usageCount: number;
    files: string[];
  }[];
  missingKeysInI18n: string[];
  summary: {
    filesToDelete: number;
    filesToMigrate: number;
    totalSizeToClean: number;
    backupCreated: boolean;
    compilationValid: boolean;
  };
}

class I18nAuditTool {
  private report: AuditReport;
  private logger: (message: string, level?: 'info' | 'warn' | 'error') => void;

  constructor() {
    this.report = {
      timestamp: new Date().toISOString(),
      totalFilesScanned: 0,
      classifications: {
        tempI18nUsage: [],
        obsoleteDocs: [],
        obsoleteScripts: [],
        obsoleteReports: [],
        toKeep: [],
        toMigrate: []
      },
      tempI18nKeys: [],
      missingKeysInI18n: [],
      summary: {
        filesToDelete: 0,
        filesToMigrate: 0,
        totalSizeToClean: 0,
        backupCreated: false,
        compilationValid: false
      }
    };

    this.logger = (message: string, level: 'info' | 'warn' | 'error' = 'info') => {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
      console.log(logMessage);
      
      // Écrire dans le fichier de log
      fs.appendFile(CONFIG.logFile, logMessage + '\n').catch(console.error);
    };
  }

  /**
   * Point d'entrée principal de l'audit
   */
  async runAudit(options: { clean?: boolean; backupOnly?: boolean } = {}): Promise<void> {
    this.logger('🔍 Début de l\'audit i18n global');

    try {
      // 1. Scanner tous les fichiers du projet
      await this.scanProjectFiles();

      // 2. Extraire et analyser les clés temp-i18n
      await this.analyzeTempI18nKeys();

      // 3. Vérifier les clés manquantes dans le système i18n
      await this.checkMissingKeysInI18n();

      // 4. Générer le rapport
      await this.generateReport();

      // 5. Créer une sauvegarde si demandé
      if (options.clean || options.backupOnly) {
        await this.createBackup();
      }

      // 6. Nettoyer les fichiers obsolètes si demandé
      if (options.clean && !options.backupOnly) {
        await this.cleanObsoleteFiles();
        await this.validateCompilation();
      }

      this.logger('✅ Audit terminé avec succès');
      this.printSummary();

    } catch (error) {
      this.logger(`❌ Erreur lors de l'audit: ${error}`, 'error');
      throw error;
    }
  }

  /**
   * Scanner tous les fichiers du projet pour les classifier
   */
  private async scanProjectFiles(): Promise<void> {
    this.logger('📁 Scan des fichiers du projet...');

    const filesToScan = await this.getAllProjectFiles();
    this.report.totalFilesScanned = filesToScan.length;

    for (const filePath of filesToScan) {
      try {
        const classification = await this.classifyFile(filePath);
        if (classification) {
          this.addToClassification(classification);
        }
      } catch (error) {
        this.logger(`⚠️ Erreur lors de la classification de ${filePath}: ${error}`, 'warn');
      }
    }

    this.logger(`📊 ${filesToScan.length} fichiers scannés`);
  }

  /**
   * Obtenir tous les fichiers du projet à scanner
   */
  private async getAllProjectFiles(): Promise<string[]> {
    const files: string[] = [];
    
    const scanDirectory = async (dir: string): Promise<void> => {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relativePath = path.relative(CONFIG.projectRoot, fullPath);
        
        // Ignorer certains dossiers
        if (entry.isDirectory()) {
          if (!this.shouldIgnoreDirectory(entry.name)) {
            await scanDirectory(fullPath);
          }
        } else if (entry.isFile()) {
          if (this.shouldScanFile(relativePath)) {
            files.push(relativePath);
          }
        }
      }
    };

    await scanDirectory(CONFIG.projectRoot);
    return files;
  }

  /**
   * Vérifier si un dossier doit être ignoré
   */
  private shouldIgnoreDirectory(dirName: string): boolean {
    const ignoredDirs = [
      'node_modules', '.git', '.svelte-kit', 'build', 'dist', 
      '.generated', 'cdk.out', '.aws-sam', 'coverage'
    ];
    return ignoredDirs.includes(dirName);
  }

  /**
   * Vérifier si un fichier doit être scanné
   */
  private shouldScanFile(filePath: string): boolean {
    // Fichiers à scanner pour l'audit i18n
    const extensions = ['.ts', '.js', '.svelte', '.md', '.json'];
    const hasValidExtension = extensions.some(ext => filePath.endsWith(ext));
    
    // Ignorer certains fichiers
    const ignoredPatterns = [
      'package-lock.json',
      'tsconfig.json',
      '.gitignore',
      'LICENSE',
      'NOTICE'
    ];
    
    return hasValidExtension && !ignoredPatterns.some(pattern => filePath.includes(pattern));
  }

  /**
   * Classifier un fichier selon son type et son contenu
   */
  private async classifyFile(filePath: string): Promise<FileClassification | null> {
    const fullPath = path.join(CONFIG.projectRoot, filePath);
    const stats = await fs.stat(fullPath);
    const content = await fs.readFile(fullPath, 'utf-8');

    // Classification basée sur le contenu et le nom
    let type: FileClassification['type'];
    let reason: string;
    let usageCount = 0;
    let keys: string[] = [];

    // 1. Fichiers utilisant temp-i18n
    if (this.containsTempI18nUsage(content)) {
      type = 'temp-i18n-usage';
      reason = 'Fichier utilisant le système temp-i18n';
      usageCount = this.countTempI18nUsage(content);
      keys = this.extractUsedKeys(content);
    }
    // 2. Documentation obsolète i18n
    else if (this.isObsoleteI18nDoc(filePath, content)) {
      type = 'obsolete-doc';
      reason = 'Documentation i18n obsolète';
    }
    // 3. Scripts temporaires i18n
    else if (this.isObsoleteI18nScript(filePath, content)) {
      type = 'obsolete-script';
      reason = 'Script temporaire i18n';
    }
    // 4. Rapports i18n
    else if (this.isObsoleteI18nReport(filePath, content)) {
      type = 'obsolete-report';
      reason = 'Rapport i18n obsolète';
    }
    // 5. Fichiers à conserver
    else if (this.shouldKeepFile(filePath, content)) {
      type = 'to-keep';
      reason = 'Fichier du système i18n à conserver';
    }
    // 6. Fichiers à migrer
    else if (this.needsMigration(filePath, content)) {
      type = 'to-migrate';
      reason = 'Fichier nécessitant une migration i18n';
    }
    else {
      // Fichier non pertinent pour l'audit i18n
      return null;
    }

    return {
      path: filePath,
      type,
      reason,
      size: stats.size,
      lastModified: stats.mtime,
      usageCount,
      keys
    };
  }

  /**
   * Vérifier si le fichier contient des usages de temp-i18n
   */
  private containsTempI18nUsage(content: string): boolean {
    const patterns = [
      /from\s+['"].*temp-i18n['"]/,
      /import.*temp-i18n/,
      /\$t\(/,
      /\bt\(/
    ];
    return patterns.some(pattern => pattern.test(content));
  }

  /**
   * Compter les usages de temp-i18n dans un fichier
   */
  private countTempI18nUsage(content: string): number {
    const patterns = [/\$t\(/g, /\bt\(/g];
    let count = 0;
    patterns.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) count += matches.length;
    });
    return count;
  }

  /**
   * Extraire les clés utilisées dans un fichier
   */
  private extractUsedKeys(content: string): string[] {
    const keys: string[] = [];
    const patterns = [
      /\$t\(['"`]([^'"`]+)['"`]\)/g,
      /\bt\(['"`]([^'"`]+)['"`]\)/g
    ];
    
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        keys.push(match[1]);
      }
    });
    
    return Array.from(new Set(keys)); // Dédupliquer
  }

  /**
   * Vérifier si c'est de la documentation i18n obsolète
   */
  private isObsoleteI18nDoc(filePath: string, content: string): boolean {
    const docPatterns = [
      /TRANSLATION.*REPORT/i,
      /TRANSLATION.*SUMMARY/i,
      /TRANSLATION.*GUIDE/i,
      /i18n.*README/i,
      /CHANGELOG.*i18n/i
    ];
    
    const isDocFile = filePath.endsWith('.md') || filePath.includes('README');
    const hasI18nContent = docPatterns.some(pattern => 
      pattern.test(filePath) || pattern.test(content)
    );
    
    return isDocFile && hasI18nContent;
  }

  /**
   * Vérifier si c'est un script temporaire i18n
   */
  private isObsoleteI18nScript(filePath: string, content: string): boolean {
    const scriptPatterns = [
      /fix.*translation/i,
      /fix.*i18n/i,
      /complete.*translation/i,
      /merge.*translation/i,
      /validate.*i18n/i,
      /translation.*fix/i
    ];
    
    const isScriptFile = filePath.endsWith('.js') || filePath.endsWith('.ts');
    const hasI18nScriptContent = scriptPatterns.some(pattern => 
      pattern.test(filePath) || pattern.test(content)
    );
    
    return isScriptFile && hasI18nScriptContent && !filePath.includes('src/lib/');
  }

  /**
   * Vérifier si c'est un rapport i18n obsolète
   */
  private isObsoleteI18nReport(filePath: string, content: string): boolean {
    const reportPatterns = [
      /TRANSLATION.*REPORT/i,
      /TRANSLATION.*SUCCESS/i,
      /TRANSLATION.*FIXED/i,
      /TRANSLATION.*CLEANUP/i,
      /TYPESCRIPT.*FIXES/i
    ];
    
    return reportPatterns.some(pattern => 
      pattern.test(filePath) || (filePath.endsWith('.md') && pattern.test(content))
    );
  }

  /**
   * Vérifier si le fichier doit être conservé
   */
  private shouldKeepFile(filePath: string, content: string): boolean {
    // Fichiers du système i18n à conserver
    return filePath.includes('src/lib/i18n/') || 
           filePath === CONFIG.tempI18nFile ||
           filePath.includes('i18n-audit-migration');
  }

  /**
   * Vérifier si le fichier nécessite une migration
   */
  private needsMigration(filePath: string, content: string): boolean {
    // Pour l'instant, on se base sur l'usage de temp-i18n
    // Cette logique sera affinée dans les tâches suivantes
    return false;
  }

  /**
   * Ajouter une classification au rapport
   */
  private addToClassification(classification: FileClassification): void {
    switch (classification.type) {
      case 'temp-i18n-usage':
        this.report.classifications.tempI18nUsage.push(classification);
        break;
      case 'obsolete-doc':
        this.report.classifications.obsoleteDocs.push(classification);
        break;
      case 'obsolete-script':
        this.report.classifications.obsoleteScripts.push(classification);
        break;
      case 'obsolete-report':
        this.report.classifications.obsoleteReports.push(classification);
        break;
      case 'to-keep':
        this.report.classifications.toKeep.push(classification);
        break;
      case 'to-migrate':
        this.report.classifications.toMigrate.push(classification);
        break;
    }
  }

  /**
   * Analyser les clés du fichier temp-i18n
   */
  private async analyzeTempI18nKeys(): Promise<void> {
    this.logger('🔑 Analyse des clés temp-i18n...');

    try {
      const tempI18nPath = path.join(CONFIG.projectRoot, CONFIG.tempI18nFile);
      const content = await fs.readFile(tempI18nPath, 'utf-8');
      
      // Extraire les clés du fichier temp-i18n
      const keyPattern = /['"`]([^'"`]+)['"`]\s*:\s*['"`]([^'"`]+)['"`]/g;
      let match;
      
      while ((match = keyPattern.exec(content)) !== null) {
        const key = match[1];
        const value = match[2];
        
        // Compter l'usage de cette clé dans le projet
        const usageCount = await this.countKeyUsageInProject(key);
        const files = await this.findFilesUsingKey(key);
        
        this.report.tempI18nKeys.push({
          key,
          value,
          usageCount,
          files
        });
      }

      this.logger(`📊 ${this.report.tempI18nKeys.length} clés analysées`);
    } catch (error) {
      this.logger(`⚠️ Erreur lors de l'analyse des clés temp-i18n: ${error}`, 'warn');
    }
  }

  /**
   * Compter l'usage d'une clé dans le projet
   */
  private async countKeyUsageInProject(key: string): Promise<number> {
    let count = 0;
    
    for (const file of this.report.classifications.tempI18nUsage) {
      if (file.keys?.includes(key)) {
        count += file.usageCount || 0;
      }
    }
    
    return count;
  }

  /**
   * Trouver les fichiers utilisant une clé spécifique
   */
  private async findFilesUsingKey(key: string): Promise<string[]> {
    const files: string[] = [];
    
    for (const file of this.report.classifications.tempI18nUsage) {
      if (file.keys?.includes(key)) {
        files.push(file.path);
      }
    }
    
    return files;
  }

  /**
   * Vérifier les clés manquantes dans le système i18n
   */
  private async checkMissingKeysInI18n(): Promise<void> {
    this.logger('🔍 Vérification des clés manquantes dans le système i18n...');

    try {
      const frJsonPath = path.join(CONFIG.projectRoot, CONFIG.i18nSystemPath, 'locales/fr.json');
      const frContent = await fs.readFile(frJsonPath, 'utf-8');
      const frTranslations = JSON.parse(frContent);
      
      // Fonction récursive pour obtenir toutes les clés
      const getAllKeys = (obj: any, prefix = ''): string[] => {
        const keys: string[] = [];
        for (const [key, value] of Object.entries(obj)) {
          const fullKey = prefix ? `${prefix}.${key}` : key;
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            keys.push(...getAllKeys(value, fullKey));
          } else {
            keys.push(fullKey);
          }
        }
        return keys;
      };
      
      const existingKeys = getAllKeys(frTranslations);
      
      // Vérifier quelles clés temp-i18n sont manquantes
      for (const tempKey of this.report.tempI18nKeys) {
        if (!existingKeys.includes(tempKey.key)) {
          this.report.missingKeysInI18n.push(tempKey.key);
        }
      }

      this.logger(`📊 ${this.report.missingKeysInI18n.length} clés manquantes identifiées`);
    } catch (error) {
      this.logger(`⚠️ Erreur lors de la vérification des clés: ${error}`, 'warn');
    }
  }

  /**
   * Créer une sauvegarde sécurisée des fichiers à supprimer
   */
  private async createBackup(): Promise<void> {
    this.logger('💾 Création de la sauvegarde...');

    try {
      // Créer le dossier de sauvegarde
      await fs.mkdir(CONFIG.backupDir, { recursive: true });
      
      const filesToBackup = [
        ...this.report.classifications.obsoleteDocs,
        ...this.report.classifications.obsoleteScripts,
        ...this.report.classifications.obsoleteReports
      ];

      for (const file of filesToBackup) {
        const sourcePath = path.join(CONFIG.projectRoot, file.path);
        const backupPath = path.join(CONFIG.backupDir, file.path);
        
        // Créer les dossiers nécessaires
        await fs.mkdir(path.dirname(backupPath), { recursive: true });
        
        // Copier le fichier
        await fs.copyFile(sourcePath, backupPath);
      }

      // Créer un fichier de métadonnées de sauvegarde
      const backupMetadata = {
        timestamp: new Date().toISOString(),
        files: filesToBackup.map(f => ({
          path: f.path,
          size: f.size,
          reason: f.reason
        })),
        totalFiles: filesToBackup.length,
        totalSize: filesToBackup.reduce((sum, f) => sum + f.size, 0)
      };

      await fs.writeFile(
        path.join(CONFIG.backupDir, 'backup-metadata.json'),
        JSON.stringify(backupMetadata, null, 2)
      );

      this.report.summary.backupCreated = true;
      this.logger(`✅ Sauvegarde créée: ${filesToBackup.length} fichiers`);
    } catch (error) {
      this.logger(`❌ Erreur lors de la création de la sauvegarde: ${error}`, 'error');
      throw error;
    }
  }

  /**
   * Nettoyer les fichiers obsolètes
   */
  private async cleanObsoleteFiles(): Promise<void> {
    this.logger('🧹 Nettoyage des fichiers obsolètes...');

    const filesToDelete = [
      ...this.report.classifications.obsoleteDocs,
      ...this.report.classifications.obsoleteScripts,
      ...this.report.classifications.obsoleteReports
    ];

    let deletedCount = 0;
    let totalSize = 0;

    for (const file of filesToDelete) {
      try {
        const filePath = path.join(CONFIG.projectRoot, file.path);
        await fs.unlink(filePath);
        deletedCount++;
        totalSize += file.size;
        this.logger(`🗑️ Supprimé: ${file.path}`);
      } catch (error) {
        this.logger(`⚠️ Impossible de supprimer ${file.path}: ${error}`, 'warn');
      }
    }

    this.report.summary.filesToDelete = deletedCount;
    this.report.summary.totalSizeToClean = totalSize;
    
    this.logger(`✅ Nettoyage terminé: ${deletedCount} fichiers supprimés (${this.formatBytes(totalSize)})`);
  }

  /**
   * Valider que le projet compile encore après nettoyage
   */
  private async validateCompilation(): Promise<void> {
    this.logger('🔨 Validation de la compilation...');

    try {
      // Tester la compilation TypeScript du frontend
      execSync('npm run check', { 
        cwd: path.join(CONFIG.projectRoot, 'frontend'),
        stdio: 'pipe'
      });
      
      this.report.summary.compilationValid = true;
      this.logger('✅ Compilation validée avec succès');
    } catch (error) {
      this.report.summary.compilationValid = false;
      this.logger(`❌ Erreur de compilation: ${error}`, 'error');
      
      // En cas d'erreur, proposer de restaurer la sauvegarde
      this.logger('💡 Utilisez la sauvegarde pour restaurer les fichiers si nécessaire');
    }
  }

  /**
   * Générer le rapport d'audit
   */
  private async generateReport(): Promise<void> {
    this.logger('📊 Génération du rapport...');

    // Calculer les statistiques du résumé
    this.report.summary.filesToMigrate = this.report.classifications.tempI18nUsage.length;

    // Écrire le rapport JSON
    await fs.writeFile(
      CONFIG.reportFile,
      JSON.stringify(this.report, null, 2)
    );

    // Générer un rapport lisible
    const readableReport = this.generateReadableReport();
    await fs.writeFile(
      'i18n-audit-report.md',
      readableReport
    );

    this.logger('✅ Rapport généré: i18n-audit-report.json et i18n-audit-report.md');
  }

  /**
   * Générer un rapport lisible en Markdown
   */
  private generateReadableReport(): string {
    const report = this.report;
    
    return `# Rapport d'Audit i18n - Migration temp-i18n

**Date:** ${new Date(report.timestamp).toLocaleString('fr-FR')}
**Fichiers scannés:** ${report.totalFilesScanned}

## Résumé Exécutif

- **Fichiers utilisant temp-i18n:** ${report.classifications.tempI18nUsage.length}
- **Fichiers obsolètes identifiés:** ${report.classifications.obsoleteDocs.length + report.classifications.obsoleteScripts.length + report.classifications.obsoleteReports.length}
- **Clés temp-i18n trouvées:** ${report.tempI18nKeys.length}
- **Clés manquantes dans i18n:** ${report.missingKeysInI18n.length}

## Fichiers Utilisant temp-i18n (${report.classifications.tempI18nUsage.length})

${report.classifications.tempI18nUsage.map(f => 
  `- \`${f.path}\` (${f.usageCount} usages, ${this.formatBytes(f.size)})`
).join('\n')}

## Documentation Obsolète (${report.classifications.obsoleteDocs.length})

${report.classifications.obsoleteDocs.map(f => 
  `- \`${f.path}\` - ${f.reason} (${this.formatBytes(f.size)})`
).join('\n')}

## Scripts Temporaires (${report.classifications.obsoleteScripts.length})

${report.classifications.obsoleteScripts.map(f => 
  `- \`${f.path}\` - ${f.reason} (${this.formatBytes(f.size)})`
).join('\n')}

## Rapports Obsolètes (${report.classifications.obsoleteReports.length})

${report.classifications.obsoleteReports.map(f => 
  `- \`${f.path}\` - ${f.reason} (${this.formatBytes(f.size)})`
).join('\n')}

## Clés temp-i18n les Plus Utilisées

${report.tempI18nKeys
  .sort((a, b) => b.usageCount - a.usageCount)
  .slice(0, 10)
  .map(k => `- \`${k.key}\`: ${k.usageCount} usages`)
  .join('\n')}

## Clés Manquantes dans le Système i18n (${report.missingKeysInI18n.length})

${report.missingKeysInI18n.slice(0, 20).map(k => `- \`${k}\``).join('\n')}
${report.missingKeysInI18n.length > 20 ? `\n... et ${report.missingKeysInI18n.length - 20} autres` : ''}

## Actions Recommandées

1. **Synchroniser les clés manquantes** dans le système i18n
2. **Migrer les ${report.classifications.tempI18nUsage.length} fichiers** utilisant temp-i18n
3. **Nettoyer les fichiers obsolètes** (${report.classifications.obsoleteDocs.length + report.classifications.obsoleteScripts.length + report.classifications.obsoleteReports.length} fichiers, ${this.formatBytes(report.classifications.obsoleteDocs.reduce((sum, f) => sum + f.size, 0) + report.classifications.obsoleteScripts.reduce((sum, f) => sum + f.size, 0) + report.classifications.obsoleteReports.reduce((sum, f) => sum + f.size, 0))})

## Commandes Suivantes

\`\`\`bash
# Nettoyer les fichiers obsolètes
npm run i18n:audit-migration -- --clean

# Synchroniser les clés manquantes
npm run i18n:sync-keys

# Commencer la migration par lots
npm run i18n:migrate-batch ui-components
\`\`\`
`;
  }

  /**
   * Afficher le résumé de l'audit
   */
  private printSummary(): void {
    console.log('\n' + '='.repeat(60));
    console.log('📊 RÉSUMÉ DE L\'AUDIT I18N');
    console.log('='.repeat(60));
    console.log(`📁 Fichiers scannés: ${this.report.totalFilesScanned}`);
    console.log(`🔄 Fichiers à migrer: ${this.report.classifications.tempI18nUsage.length}`);
    console.log(`🗑️ Fichiers obsolètes: ${this.report.classifications.obsoleteDocs.length + this.report.classifications.obsoleteScripts.length + this.report.classifications.obsoleteReports.length}`);
    console.log(`🔑 Clés temp-i18n: ${this.report.tempI18nKeys.length}`);
    console.log(`❌ Clés manquantes: ${this.report.missingKeysInI18n.length}`);
    
    if (this.report.summary.backupCreated) {
      console.log(`💾 Sauvegarde: ${CONFIG.backupDir}`);
    }
    
    if (this.report.summary.filesToDelete > 0) {
      console.log(`🧹 Fichiers nettoyés: ${this.report.summary.filesToDelete} (${this.formatBytes(this.report.summary.totalSizeToClean)})`);
    }
    
    console.log(`✅ Compilation: ${this.report.summary.compilationValid ? 'Valide' : 'Erreur'}`);
    console.log('\n📄 Rapports générés:');
    console.log(`   - ${CONFIG.reportFile}`);
    console.log(`   - i18n-audit-report.md`);
    console.log(`   - ${CONFIG.logFile}`);
    console.log('='.repeat(60));
  }

  /**
   * Formater la taille en bytes
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// Point d'entrée du script
async function main() {
  const args = process.argv.slice(2);
  const options = {
    clean: args.includes('--clean'),
    backupOnly: args.includes('--backup-only')
  };

  const auditTool = new I18nAuditTool();
  
  try {
    await auditTool.runAudit(options);
    process.exit(0);
  } catch (error) {
    console.error('❌ Échec de l\'audit:', error);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { I18nAuditTool };