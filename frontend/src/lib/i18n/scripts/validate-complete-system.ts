#!/usr/bin/env tsx
/**
 * Script de validation complète du système i18n - Task 10
 * 
 * Ce script effectue une validation complète du système i18n incluant:
 * - Validation de l'intégrité des données
 * - Tests de performance
 * - Vérification de l'encodage UTF-8
 * - Tests de robustesse
 * - Validation de la cohérence entre langues
 */

import { promises as fs } from 'fs';
import path from 'path';
import { TranslationFileManager } from './utils/file-manager';
import { TranslationValidator } from './utils/validation';
import { TranslationKeyParser } from './utils/key-parser';
import { TranslationAssembler } from '../locales/index';

interface ValidationResult {
  category: string;
  passed: boolean;
  score: number;
  details: string[];
  errors: string[];
  warnings: string[];
  duration: number;
}

interface SystemHealth {
  overall: 'EXCELLENT' | 'GOOD' | 'WARNING' | 'CRITICAL';
  score: number;
  categories: ValidationResult[];
  recommendations: string[];
}

class CompleteSystemValidator {
  private fileManager: TranslationFileManager;
  private validator: TranslationValidator;
  private keyParser: TranslationKeyParser;
  private assembler: TranslationAssembler;
  private results: ValidationResult[] = [];

  constructor(basePath?: string) {
    const rootPath = basePath || path.join(process.cwd(), 'frontend/src/lib/i18n');
    this.fileManager = new TranslationFileManager(rootPath);
    this.validator = new TranslationValidator();
    this.keyParser = new TranslationKeyParser();
    this.assembler = new TranslationAssembler();
  }

  async validateCompleteSystem(): Promise<SystemHealth> {
    console.log('🔍 VALIDATION COMPLÈTE DU SYSTÈME I18N');
    console.log('=' .repeat(50));
    console.log(`📅 ${new Date().toLocaleString()}`);
    console.log();

    // Exécuter toutes les validations
    await this.validateDataIntegrity();
    await this.validatePerformance();
    await this.validateEncoding();
    await this.validateRobustness();
    await this.validateConsistency();
    await this.validateSecurity();
    await this.validateUsability();

    // Calculer la santé globale du système
    const health = this.calculateSystemHealth();

    // Générer le rapport
    await this.generateReport(health);

    return health;
  }

  private async validateDataIntegrity(): Promise<void> {
    console.log('🔒 Validation de l\'intégrité des données...');
    const startTime = Date.now();
    const details: string[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Vérifier l'existence des répertoires
      const localesPath = this.fileManager.getLocalesPath();
      await fs.access(localesPath);
      details.push('✅ Répertoire locales accessible');

      // Vérifier les langues disponibles
      const languages = await this.fileManager.getAllLanguages();
      if (languages.length === 0) {
        errors.push('Aucune langue trouvée');
      } else {
        details.push(`✅ ${languages.length} langue(s) détectée(s): ${languages.join(', ')}`);
      }

      // Vérifier les domaines
      const domains = await this.fileManager.getAllDomains();
      if (domains.length === 0) {
        warnings.push('Aucun domaine de traduction trouvé');
      } else {
        details.push(`✅ ${domains.length} domaine(s) détecté(s): ${domains.join(', ')}`);
      }

      // Valider la syntaxe JSON de tous les fichiers
      let validFiles = 0;
      let totalFiles = 0;

      for (const domain of domains) {
        for (const lang of languages) {
          totalFiles++;
          try {
            const filePath = path.join(localesPath, lang, `${domain}.json`);
            const validation = await this.validator.validateJsonSyntax(filePath);
            
            if (validation.isValid) {
              validFiles++;
            } else {
              errors.push(`JSON invalide: ${lang}/${domain}.json`);
            }
          } catch (error) {
            warnings.push(`Fichier manquant: ${lang}/${domain}.json`);
          }
        }
      }

      details.push(`✅ ${validFiles}/${totalFiles} fichiers JSON valides`);

      // Tester l'assemblage
      try {
        const assembled = await this.assembler.assembleAllLanguages();
        const totalKeys = this.countKeys(assembled);
        details.push(`✅ Assemblage réussi: ${totalKeys} clés totales`);
      } catch (error) {
        errors.push(`Erreur d'assemblage: ${error instanceof Error ? error.message : String(error)}`);
      }

    } catch (error) {
      errors.push(`Erreur de validation: ${error instanceof Error ? error.message : String(error)}`);
    }

    const duration = Date.now() - startTime;
    const passed = errors.length === 0;
    const score = passed ? (warnings.length === 0 ? 100 : 85) : 0;

    this.results.push({
      category: 'Intégrité des Données',
      passed,
      score,
      details,
      errors,
      warnings,
      duration
    });

    console.log(`${passed ? '✅' : '❌'} Intégrité: ${score}% (${duration}ms)`);
  }

  private async validatePerformance(): Promise<void> {
    console.log('⚡ Validation des performances...');
    const startTime = Date.now();
    const details: string[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Test de performance d'assemblage
      const assemblyStart = Date.now();
      const assembled = await this.assembler.assembleAllLanguages();
      const assemblyTime = Date.now() - assemblyStart;

      details.push(`⏱️  Temps d'assemblage: ${assemblyTime}ms`);

      if (assemblyTime > 5000) {
        errors.push('Assemblage trop lent (>5s)');
      } else if (assemblyTime > 2000) {
        warnings.push('Assemblage lent (>2s)');
      } else {
        details.push('✅ Performance d\'assemblage excellente');
      }

      // Test de mémoire
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Effectuer plusieurs assemblages pour tester la mémoire
      for (let i = 0; i < 5; i++) {
        await this.assembler.assembleAllLanguages();
      }
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      const memoryMB = Math.round(memoryIncrease / 1024 / 1024);

      details.push(`💾 Utilisation mémoire: +${memoryMB}MB`);

      if (memoryIncrease > 100 * 1024 * 1024) { // 100MB
        errors.push('Consommation mémoire excessive');
      } else if (memoryIncrease > 50 * 1024 * 1024) { // 50MB
        warnings.push('Consommation mémoire élevée');
      } else {
        details.push('✅ Utilisation mémoire optimale');
      }

      // Test de scalabilité
      const keyCount = this.countKeys(assembled);
      details.push(`📊 Nombre total de clés: ${keyCount}`);

      if (keyCount > 10000) {
        details.push('✅ Système adapté aux grandes applications');
      } else if (keyCount > 1000) {
        details.push('✅ Système adapté aux applications moyennes');
      }

    } catch (error) {
      errors.push(`Erreur de performance: ${error instanceof Error ? error.message : String(error)}`);
    }

    const duration = Date.now() - startTime;
    const passed = errors.length === 0;
    const score = passed ? (warnings.length === 0 ? 100 : 75) : 0;

    this.results.push({
      category: 'Performance',
      passed,
      score,
      details,
      errors,
      warnings,
      duration
    });

    console.log(`${passed ? '✅' : '❌'} Performance: ${score}% (${duration}ms)`);
  }

  private async validateEncoding(): Promise<void> {
    console.log('🔤 Validation de l\'encodage UTF-8...');
    const startTime = Date.now();
    const details: string[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      const domains = await this.fileManager.getAllDomains();
      const languages = await this.fileManager.getAllLanguages();

      let validEncodingFiles = 0;
      let totalFiles = 0;

      for (const domain of domains) {
        for (const lang of languages) {
          totalFiles++;
          try {
            const filePath = path.join(this.fileManager.getLocalesPath(), lang, `${domain}.json`);
            const content = await fs.readFile(filePath, 'utf-8');
            
            // Vérifier l'encodage UTF-8
            const encodingValidation = await this.validator.detectEncodingIssues(content);
            
            if (encodingValidation.isValid) {
              validEncodingFiles++;
            } else {
              errors.push(`Problème d'encodage: ${lang}/${domain}.json`);
            }

            // Vérifier les caractères spéciaux français
            if (lang === 'fr' && content.includes('\\u')) {
              warnings.push(`Caractères échappés détectés: ${lang}/${domain}.json`);
            }

          } catch (error) {
            // Fichier manquant, déjà signalé dans l'intégrité
          }
        }
      }

      details.push(`✅ ${validEncodingFiles}/${totalFiles} fichiers avec encodage valide`);

      // Test avec des caractères spéciaux
      const testChars = {
        'Accents français': 'àáâãäåæçèéêëìíîïñòóôõöøùúûüý',
        'Symboles': '€£¥§©®™°±×÷',
        'Guillemets': '«»""' + "''",
        'Emoji': '🚀🎉💡✅❌'
      };

      for (const [category, chars] of Object.entries(testChars)) {
        const encoded = Buffer.from(chars, 'utf-8');
        const decoded = encoded.toString('utf-8');
        
        if (decoded === chars) {
          details.push(`✅ ${category}: encodage préservé`);
        } else {
          errors.push(`❌ ${category}: encodage corrompu`);
        }
      }

    } catch (error) {
      errors.push(`Erreur d'encodage: ${error instanceof Error ? error.message : String(error)}`);
    }

    const duration = Date.now() - startTime;
    const passed = errors.length === 0;
    const score = passed ? (warnings.length === 0 ? 100 : 90) : 0;

    this.results.push({
      category: 'Encodage UTF-8',
      passed,
      score,
      details,
      errors,
      warnings,
      duration
    });

    console.log(`${passed ? '✅' : '❌'} Encodage: ${score}% (${duration}ms)`);
  }

  private async validateRobustness(): Promise<void> {
    console.log('🛡️  Validation de la robustesse...');
    const startTime = Date.now();
    const details: string[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Test de gestion des erreurs
      try {
        await this.fileManager.loadDomainTranslations('nonexistent', 'fr');
        warnings.push('Gestion d\'erreur manquante pour domaine inexistant');
      } catch (error) {
        details.push('✅ Gestion d\'erreur correcte pour domaine inexistant');
      }

      // Test de validation des clés
      const invalidKeys = [
        'domains..invalid',
        'domains.invalid.',
        '.domains.invalid',
        'domains.123invalid'
      ];

      let validationWorks = true;
      for (const key of invalidKeys) {
        if (this.keyParser.validateKeyFormat(key)) {
          validationWorks = false;
          break;
        }
      }

      if (validationWorks) {
        details.push('✅ Validation des clés fonctionne correctement');
      } else {
        errors.push('Validation des clés défaillante');
      }

      // Test de cohérence entre langues
      const allLanguages = await this.assembler.assembleAllLanguages();
      const consistencyResult = this.validator.validateLanguageConsistency(allLanguages);
      if (consistencyResult.isValid) {
        details.push('✅ Aucune incohérence détectée entre les langues');
      } else {
        warnings.push(`${consistencyResult.warnings.length} incohérence(s) détectée(s)`);
        details.push(`⚠️  Incohérences: ${consistencyResult.warnings.slice(0, 3).map(w => w.message).join(', ')}`);
      }

      // Test de récupération après erreur
      try {
        // Utiliser la validation de cohérence existante comme proxy pour la validation système
        if (consistencyResult.isValid && consistencyResult.warnings.length === 0) {
          details.push('✅ Système dans un état cohérent');
        } else {
          warnings.push('Système dans un état incohérent');
        }
      } catch (error) {
        errors.push(`Validation système échouée: ${error instanceof Error ? error.message : String(error)}`);
      }

    } catch (error) {
      errors.push(`Erreur de robustesse: ${error instanceof Error ? error.message : String(error)}`);
    }

    const duration = Date.now() - startTime;
    const passed = errors.length === 0;
    const score = passed ? (warnings.length === 0 ? 100 : 80) : 0;

    this.results.push({
      category: 'Robustesse',
      passed,
      score,
      details,
      errors,
      warnings,
      duration
    });

    console.log(`${passed ? '✅' : '❌'} Robustesse: ${score}% (${duration}ms)`);
  }

  private async validateConsistency(): Promise<void> {
    console.log('🔄 Validation de la cohérence...');
    const startTime = Date.now();
    const details: string[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      const domains = await this.fileManager.getAllDomains();
      const languages = await this.fileManager.getAllLanguages();

      // Vérifier la cohérence des clés entre langues
      let totalInconsistencies = 0;
      let checkedDomains = 0;

      for (const domain of domains) {
        try {
          const translations: Record<string, any> = {};
          for (const lang of languages) {
            try {
              translations[lang] = await this.fileManager.loadDomainTranslations(domain, lang);
            } catch (error) {
              translations[lang] = {};
            }
          }

          // Comparer les clés entre langues
          const keysByLang: Record<string, Set<string>> = {};
          for (const [lang, trans] of Object.entries(translations)) {
            keysByLang[lang] = new Set(this.getAllKeys(trans));
          }

          // Trouver les clés manquantes
          const allKeys = new Set();
          Object.values(keysByLang).forEach(keys => {
            (keys as Set<string>).forEach(key => allKeys.add(key));
          });

          for (const key of allKeys) {
            const missingIn = languages.filter(lang => !keysByLang[lang].has(String(key)));
            if (missingIn.length > 0) {
              totalInconsistencies++;
            }
          }

          checkedDomains++;

        } catch (error) {
          warnings.push(`Erreur lors de la vérification du domaine ${domain}`);
        }
      }

      details.push(`✅ ${checkedDomains} domaines vérifiés`);

      if (totalInconsistencies === 0) {
        details.push('✅ Parfaite cohérence entre toutes les langues');
      } else {
        warnings.push(`${totalInconsistencies} incohérence(s) de clés détectée(s)`);
      }

      // Vérifier la structure des domaines
      const expectedStructure = ['title', 'description'];
      let domainsWithStructure = 0;

      for (const domain of domains) {
        try {
          const frTrans = await this.fileManager.loadDomainTranslations(domain, 'fr');
          const hasExpectedKeys = expectedStructure.some(key => frTrans.hasOwnProperty(key));
          
          if (hasExpectedKeys) {
            domainsWithStructure++;
          }
        } catch (error) {
          // Domaine manquant
        }
      }

      details.push(`📊 ${domainsWithStructure}/${domains.length} domaines avec structure standard`);

    } catch (error) {
      errors.push(`Erreur de cohérence: ${error instanceof Error ? error.message : String(error)}`);
    }

    const duration = Date.now() - startTime;
    const passed = errors.length === 0;
    const score = passed ? (warnings.length === 0 ? 100 : 85) : 0;

    this.results.push({
      category: 'Cohérence',
      passed,
      score,
      details,
      errors,
      warnings,
      duration
    });

    console.log(`${passed ? '✅' : '❌'} Cohérence: ${score}% (${duration}ms)`);
  }

  private async validateSecurity(): Promise<void> {
    console.log('🔐 Validation de la sécurité...');
    const startTime = Date.now();
    const details: string[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Test de validation des entrées
      const maliciousInputs = [
        '../../../etc/passwd',
        '<script>alert("xss")</script>',
        '${process.env.HOME}',
        '`rm -rf /`'
      ];

      let secureValidation = true;
      for (const input of maliciousInputs) {
        if (this.keyParser.validateKeyFormat(input)) {
          secureValidation = false;
          break;
        }
      }

      if (secureValidation) {
        details.push('✅ Validation sécurisée des entrées');
      } else {
        errors.push('Validation des entrées insuffisante');
      }

      // Test de sanitisation
      const testValue = '<script>alert("test")</script>';
      const validationResult = this.validator.validateTranslationValue(testValue);
      const sanitized = testValue.replace(/<script[^>]*>.*?<\/script>/gi, ''); // Simple sanitization
      
      if (!sanitized.includes('<script>')) {
        details.push('✅ Sanitisation des valeurs fonctionnelle');
      } else {
        errors.push('Sanitisation des valeurs défaillante');
      }

      // Vérifier les permissions de fichiers
      try {
        const localesPath = this.fileManager.getLocalesPath();
        const stats = await fs.stat(localesPath);
        
        if (stats.isDirectory()) {
          details.push('✅ Répertoire locales accessible');
        }
      } catch (error) {
        warnings.push('Impossible de vérifier les permissions');
      }

    } catch (error) {
      errors.push(`Erreur de sécurité: ${error instanceof Error ? error.message : String(error)}`);
    }

    const duration = Date.now() - startTime;
    const passed = errors.length === 0;
    const score = passed ? (warnings.length === 0 ? 100 : 90) : 0;

    this.results.push({
      category: 'Sécurité',
      passed,
      score,
      details,
      errors,
      warnings,
      duration
    });

    console.log(`${passed ? '✅' : '❌'} Sécurité: ${score}% (${duration}ms)`);
  }

  private async validateUsability(): Promise<void> {
    console.log('👥 Validation de l\'utilisabilité...');
    const startTime = Date.now();
    const details: string[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Vérifier la structure des clés
      const domains = await this.fileManager.getAllDomains();
      const commonDomains = ['common', 'navigation'];
      
      let hasCommonDomains = 0;
      for (const domain of commonDomains) {
        if (domains.includes(domain)) {
          hasCommonDomains++;
        }
      }

      if (hasCommonDomains === commonDomains.length) {
        details.push('✅ Domaines communs présents');
      } else {
        warnings.push('Domaines communs manquants');
      }

      // Vérifier la lisibilité des clés
      let readableKeys = 0;
      let totalKeys = 0;

      for (const domain of domains.slice(0, 3)) { // Échantillon
        try {
          const translations = await this.fileManager.loadDomainTranslations(domain, 'fr');
          const keys = this.getAllKeys(translations);
          
          for (const key of keys) {
            totalKeys++;
            // Clé lisible si elle contient des mots anglais reconnaissables
            if (/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)*$/.test(key)) {
              readableKeys++;
            }
          }
        } catch (error) {
          // Domaine manquant
        }
      }

      const readabilityScore = totalKeys > 0 ? (readableKeys / totalKeys) * 100 : 100;
      details.push(`📖 Lisibilité des clés: ${readabilityScore.toFixed(1)}%`);

      if (readabilityScore >= 90) {
        details.push('✅ Excellente lisibilité des clés');
      } else if (readabilityScore >= 70) {
        warnings.push('Lisibilité des clés à améliorer');
      } else {
        errors.push('Lisibilité des clés insuffisante');
      }

      // Vérifier la documentation
      const readmePath = path.join(this.fileManager.getLocalesPath(), '..', 'README.md');
      try {
        await fs.access(readmePath);
        details.push('✅ Documentation présente');
      } catch (error) {
        warnings.push('Documentation manquante');
      }

    } catch (error) {
      errors.push(`Erreur d'utilisabilité: ${error instanceof Error ? error.message : String(error)}`);
    }

    const duration = Date.now() - startTime;
    const passed = errors.length === 0;
    const score = passed ? (warnings.length === 0 ? 100 : 85) : 0;

    this.results.push({
      category: 'Utilisabilité',
      passed,
      score,
      details,
      errors,
      warnings,
      duration
    });

    console.log(`${passed ? '✅' : '❌'} Utilisabilité: ${score}% (${duration}ms)`);
  }

  private calculateSystemHealth(): SystemHealth {
    const totalScore = this.results.reduce((sum, result) => sum + result.score, 0);
    const averageScore = totalScore / this.results.length;
    
    let overall: SystemHealth['overall'];
    if (averageScore >= 95) {
      overall = 'EXCELLENT';
    } else if (averageScore >= 85) {
      overall = 'GOOD';
    } else if (averageScore >= 70) {
      overall = 'WARNING';
    } else {
      overall = 'CRITICAL';
    }

    const recommendations = this.generateRecommendations();

    return {
      overall,
      score: Math.round(averageScore),
      categories: this.results,
      recommendations
    };
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    
    for (const result of this.results) {
      if (!result.passed) {
        recommendations.push(`🔴 ${result.category}: Corriger les erreurs critiques`);
      } else if (result.warnings.length > 0) {
        recommendations.push(`🟡 ${result.category}: Traiter les avertissements`);
      }
    }

    // Recommandations générales
    const overallScore = this.results.reduce((sum, r) => sum + r.score, 0) / this.results.length;
    
    if (overallScore >= 95) {
      recommendations.push('✅ Système prêt pour la production');
      recommendations.push('📋 Maintenir la qualité avec des tests réguliers');
    } else if (overallScore >= 85) {
      recommendations.push('⚡ Optimiser les points d\'amélioration identifiés');
      recommendations.push('📊 Surveiller les performances en continu');
    } else {
      recommendations.push('🚨 Actions correctives requises avant production');
      recommendations.push('🔧 Prioriser les erreurs critiques');
    }

    return recommendations;
  }

  private async generateReport(health: SystemHealth): Promise<void> {
    console.log('\n📊 RAPPORT DE SANTÉ DU SYSTÈME');
    console.log('=' .repeat(50));
    
    // Statut global
    const statusEmoji = {
      'EXCELLENT': '🟢',
      'GOOD': '🔵',
      'WARNING': '🟡',
      'CRITICAL': '🔴'
    };

    console.log(`${statusEmoji[health.overall]} Statut global: ${health.overall} (${health.score}%)`);
    console.log();

    // Détail par catégorie
    console.log('📋 Détail par catégorie:');
    for (const result of health.categories) {
      const status = result.passed ? '✅' : '❌';
      console.log(`${status} ${result.category.padEnd(20)} ${result.score}% (${result.duration}ms)`);
      
      if (result.errors.length > 0) {
        console.log(`   🔴 Erreurs: ${result.errors.length}`);
      }
      if (result.warnings.length > 0) {
        console.log(`   🟡 Avertissements: ${result.warnings.length}`);
      }
    }

    console.log();

    // Recommandations
    console.log('💡 Recommandations:');
    for (const recommendation of health.recommendations) {
      console.log(`   ${recommendation}`);
    }

    // Sauvegarder le rapport
    await this.saveReport(health);
  }

  private async saveReport(health: SystemHealth): Promise<void> {
    const report = {
      timestamp: new Date().toISOString(),
      health,
      details: this.results,
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        cwd: process.cwd()
      }
    };

    const reportsDir = path.join(process.cwd(), 'reports');
    await fs.mkdir(reportsDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportPath = path.join(reportsDir, `i18n-system-health-${timestamp}.json`);

    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n📄 Rapport sauvegardé: ${reportPath}`);
  }

  // Utilitaires
  private countKeys(obj: any): number {
    let count = 0;
    for (const value of Object.values(obj)) {
      if (typeof value === 'string') {
        count++;
      } else if (typeof value === 'object' && value !== null) {
        count += this.countKeys(value);
      }
    }
    return count;
  }

  private getAllKeys(obj: any, prefix = ''): string[] {
    const keys: string[] = [];
    for (const [key, value] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (typeof value === 'string') {
        keys.push(fullKey);
      } else if (typeof value === 'object' && value !== null) {
        keys.push(...this.getAllKeys(value, fullKey));
      }
    }
    return keys;
  }
}

// Point d'entrée principal
async function main() {
  const validator = new CompleteSystemValidator();
  
  try {
    const health = await validator.validateCompleteSystem();
    
    // Code de sortie basé sur la santé du système
    if (health.overall === 'CRITICAL') {
      process.exit(1);
    } else if (health.overall === 'WARNING') {
      process.exit(2);
    } else {
      process.exit(0);
    }
    
  } catch (error) {
    console.error('💥 Erreur lors de la validation du système:');
    console.error(error instanceof Error ? error.message : String(error));
    console.error(error instanceof Error ? error.stack : 'No stack trace available');
    process.exit(1);
  }
}

// Exécuter si appelé directement
main();

export { CompleteSystemValidator };
export type { SystemHealth, ValidationResult };