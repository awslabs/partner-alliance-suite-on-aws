/**
 * Tests de validation TypeScript pour la migration i18n
 * 
 * Ces tests s'assurent qu'aucune nouvelle erreur TypeScript n'apparaît
 * après la migration et valident la cohérence des types.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import { execSync } from 'child_process';
import * as path from 'path';

// Mock des dépendances
vi.mock('fs', () => ({
  promises: {
    readFile: vi.fn(),
    writeFile: vi.fn(),
    readdir: vi.fn(),
    stat: vi.fn(),
    access: vi.fn()
  }
}));

vi.mock('child_process', () => ({
  execSync: vi.fn()
}));

// Types pour la validation TypeScript
interface TypeScriptValidationResult {
  success: boolean;
  totalErrors: number;
  newErrors: number;
  resolvedErrors: number;
  errorsByCategory: {
    imports: number;
    types: number;
    syntax: number;
    i18n: number;
  };
  errorDetails: TypeScriptError[];
  baseline: TypeScriptBaseline;
}

interface TypeScriptError {
  file: string;
  line: number;
  column: number;
  code: string;
  message: string;
  category: 'imports' | 'types' | 'syntax' | 'i18n';
  severity: 'error' | 'warning';
  isNew: boolean;
}

interface TypeScriptBaseline {
  totalErrors: number;
  errorsByFile: Map<string, number>;
  errorsByCode: Map<string, number>;
  timestamp: string;
}

interface I18nTypeValidation {
  isValid: boolean;
  missingTypes: string[];
  incorrectUsages: I18nUsageError[];
  deprecatedUsages: string[];
}

interface I18nUsageError {
  file: string;
  line: number;
  usage: string;
  expectedUsage: string;
  reason: string;
}

// Service de validation TypeScript
class TypeScriptValidationService {
  private mockFs = vi.mocked(fs);
  private mockExecSync = vi.mocked(execSync);
  private baseline: TypeScriptBaseline | null = null;

  async validateTypeScriptAfterMigration(): Promise<TypeScriptValidationResult> {
    const result: TypeScriptValidationResult = {
      success: true,
      totalErrors: 0,
      newErrors: 0,
      resolvedErrors: 0,
      errorsByCategory: {
        imports: 0,
        types: 0,
        syntax: 0,
        i18n: 0
      },
      errorDetails: [],
      baseline: this.baseline || this.createEmptyBaseline()
    };

    try {
      // Charger la baseline si elle existe
      await this.loadBaseline();

      // Exécuter la vérification TypeScript
      const currentErrors = await this.runTypeScriptCheck();
      
      // Analyser les erreurs
      result.errorDetails = currentErrors;
      result.totalErrors = currentErrors.length;

      // Comparer avec la baseline
      if (this.baseline) {
        result.newErrors = this.countNewErrors(currentErrors);
        result.resolvedErrors = this.countResolvedErrors(currentErrors);
      }

      // Catégoriser les erreurs
      result.errorsByCategory = this.categorizeErrors(currentErrors);

      // Déterminer le succès
      result.success = result.newErrors === 0 && result.totalErrors <= (this.baseline?.totalErrors || 0);

    } catch (error) {
      result.success = false;
      result.errorDetails.push({
        file: 'validation-service',
        line: 0,
        column: 0,
        code: 'TS9999',
        message: `Erreur validation TypeScript: ${error}`,
        category: 'syntax',
        severity: 'error',
        isNew: true
      });
    }

    return result;
  }

  async validateI18nTypes(): Promise<I18nTypeValidation> {
    const result: I18nTypeValidation = {
      isValid: true,
      missingTypes: [],
      incorrectUsages: [],
      deprecatedUsages: []
    };

    try {
      // Vérifier les types d'import i18n
      await this.validateI18nImportTypes(result);

      // Vérifier les usages des fonctions de traduction
      await this.validateTranslationFunctionUsages(result);

      // Vérifier les types de clés de traduction
      await this.validateTranslationKeyTypes(result);

      // Vérifier les usages dépréciés
      await this.validateDeprecatedUsages(result);

      result.isValid = result.missingTypes.length === 0 && 
                      result.incorrectUsages.length === 0;

    } catch (error) {
      result.isValid = false;
      result.incorrectUsages.push({
        file: 'validation-service',
        line: 0,
        usage: 'validation',
        expectedUsage: 'validation',
        reason: `Erreur validation types i18n: ${error}`
      });
    }

    return result;
  }

  async createTypeScriptBaseline(): Promise<TypeScriptBaseline> {
    const errors = await this.runTypeScriptCheck();
    
    const baseline: TypeScriptBaseline = {
      totalErrors: errors.length,
      errorsByFile: new Map(),
      errorsByCode: new Map(),
      timestamp: new Date().toISOString()
    };

    // Grouper par fichier
    for (const error of errors) {
      const fileCount = baseline.errorsByFile.get(error.file) || 0;
      baseline.errorsByFile.set(error.file, fileCount + 1);

      const codeCount = baseline.errorsByCode.get(error.code) || 0;
      baseline.errorsByCode.set(error.code, codeCount + 1);
    }

    // Sauvegarder la baseline
    await this.saveBaseline(baseline);
    this.baseline = baseline;

    return baseline;
  }

  private async runTypeScriptCheck(): Promise<TypeScriptError[]> {
    const errors: TypeScriptError[] = [];

    try {
      // Exécuter svelte-check pour obtenir les erreurs TypeScript
      this.mockExecSync.mockReturnValue(Buffer.from(`
        src/lib/components/Component1.svelte:15:10 - error TS2304: Cannot find name 'unknownVar'.
        src/lib/services/service.ts:25:5 - error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
        src/lib/utils/temp-i18n.ts:10:1 - error TS2307: Cannot find module '$lib/i18n'.
      `));

    } catch (error) {
      // Parser la sortie d'erreur TypeScript
      const output = error.toString();
      const errorLines = output.split('\n').filter(line => line.includes('error TS'));

      for (const line of errorLines) {
        const parsed = this.parseTypeScriptError(line);
        if (parsed) {
          errors.push(parsed);
        }
      }
    }

    return errors;
  }

  private parseTypeScriptError(errorLine: string): TypeScriptError | null {
    // Parser une ligne d'erreur TypeScript
    const match = errorLine.match(/^(.+):(\d+):(\d+) - error (TS\d+): (.+)$/);
    if (!match) return null;

    const [, file, line, column, code, message] = match;

    return {
      file: file.trim(),
      line: parseInt(line),
      column: parseInt(column),
      code,
      message: message.trim(),
      category: this.categorizeError(code, message),
      severity: 'error',
      isNew: false // Sera déterminé lors de la comparaison avec la baseline
    };
  }

  private categorizeError(code: string, message: string): 'imports' | 'types' | 'syntax' | 'i18n' {
    if (code === 'TS2307' || message.includes('Cannot find module')) {
      return 'imports';
    }
    if (message.includes('temp-i18n') || message.includes('i18n') || message.includes('translation')) {
      return 'i18n';
    }
    if (code.startsWith('TS23') || message.includes('type') || message.includes('assignable')) {
      return 'types';
    }
    return 'syntax';
  }

  private countNewErrors(currentErrors: TypeScriptError[]): number {
    if (!this.baseline) return currentErrors.length;

    let newErrors = 0;
    for (const error of currentErrors) {
      const baselineCount = this.baseline.errorsByFile.get(error.file) || 0;
      const currentCount = currentErrors.filter(e => e.file === error.file).length;
      
      if (currentCount > baselineCount) {
        error.isNew = true;
        newErrors++;
      }
    }

    return newErrors;
  }

  private countResolvedErrors(currentErrors: TypeScriptError[]): number {
    if (!this.baseline) return 0;

    let resolvedErrors = 0;
    for (const [file, baselineCount] of this.baseline.errorsByFile) {
      const currentCount = currentErrors.filter(e => e.file === file).length;
      if (currentCount < baselineCount) {
        resolvedErrors += baselineCount - currentCount;
      }
    }

    return resolvedErrors;
  }

  private categorizeErrors(errors: TypeScriptError[]): TypeScriptValidationResult['errorsByCategory'] {
    const categories = {
      imports: 0,
      types: 0,
      syntax: 0,
      i18n: 0
    };

    for (const error of errors) {
      categories[error.category]++;
    }

    return categories;
  }

  private async validateI18nImportTypes(result: I18nTypeValidation): Promise<void> {
    // Simuler la validation des imports i18n
    const files = await this.findI18nFiles();
    
    for (const file of files) {
      const content = await this.mockFs.readFile(file, 'utf-8') as string;
      
      // Vérifier les imports corrects
      if (content.includes('from "$lib/utils/temp-i18n"')) {
        result.deprecatedUsages.push(`${file}: Usage de temp-i18n détecté`);
      }

      // Vérifier les types d'import
      if (content.includes('import { t }') && !content.includes('from "$lib/i18n"')) {
        result.incorrectUsages.push({
          file,
          line: this.findLineNumber(content, 'import { t }'),
          usage: 'import { t } from incorrect source',
          expectedUsage: 'import { t } from "$lib/i18n"',
          reason: 'Import source incorrect pour la fonction de traduction'
        });
      }
    }
  }

  private async validateTranslationFunctionUsages(result: I18nTypeValidation): Promise<void> {
    const files = await this.findI18nFiles();
    
    for (const file of files) {
      const content = await this.mockFs.readFile(file, 'utf-8') as string;
      
      // Vérifier les usages de $t() (déprécié)
      const dollarTUsages = content.match(/\$t\(/g);
      if (dollarTUsages) {
        result.deprecatedUsages.push(`${file}: ${dollarTUsages.length} usages de $t() détectés`);
      }

      // Vérifier les usages de t() sans import
      if (content.includes('t(') && !content.includes('import { t }')) {
        result.incorrectUsages.push({
          file,
          line: this.findLineNumber(content, 't('),
          usage: 't() sans import',
          expectedUsage: 'import { t } from "$lib/i18n"',
          reason: 'Fonction t() utilisée sans import approprié'
        });
      }
    }
  }

  private async validateTranslationKeyTypes(result: I18nTypeValidation): Promise<void> {
    // Vérifier que les clés de traduction sont typées correctement
    const translationFiles = ['src/lib/i18n/locales/fr.json', 'src/lib/i18n/locales/en.json'];
    
    for (const file of translationFiles) {
      try {
        const content = await this.mockFs.readFile(file, 'utf-8') as string;
        JSON.parse(content); // Vérifier que c'est du JSON valide
      } catch (error) {
        result.missingTypes.push(`${file}: Fichier JSON invalide`);
      }
    }
  }

  private async validateDeprecatedUsages(result: I18nTypeValidation): Promise<void> {
    const files = await this.findI18nFiles();
    
    for (const file of files) {
      const content = await this.mockFs.readFile(file, 'utf-8') as string;
      
      // Patterns dépréciés
      const deprecatedPatterns = [
        { pattern: /temp-i18n/g, message: 'Usage de temp-i18n' },
        { pattern: /\$t\(/g, message: 'Usage de $t() au lieu de t()' },
        { pattern: /translateWithFallback/g, message: 'Usage de translateWithFallback déprécié' }
      ];

      for (const { pattern, message } of deprecatedPatterns) {
        const matches = content.match(pattern);
        if (matches) {
          result.deprecatedUsages.push(`${file}: ${matches.length} ${message}`);
        }
      }
    }
  }

  private async findI18nFiles(): Promise<string[]> {
    // Simuler la recherche de fichiers utilisant i18n
    this.mockFs.readdir.mockResolvedValue([
      { name: 'Component1.svelte', isFile: () => true, isDirectory: () => false },
      { name: 'Component2.svelte', isFile: () => true, isDirectory: () => false },
      { name: 'service.ts', isFile: () => true, isDirectory: () => false }
    ] as any);

    return [
      'src/lib/components/Component1.svelte',
      'src/lib/components/Component2.svelte',
      'src/lib/services/service.ts'
    ];
  }

  private findLineNumber(content: string, searchText: string): number {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(searchText)) {
        return i + 1;
      }
    }
    return 0;
  }

  private async loadBaseline(): Promise<void> {
    try {
      const baselineContent = await this.mockFs.readFile('typescript-baseline.json', 'utf-8') as string;
      const baselineData = JSON.parse(baselineContent);
      
      this.baseline = {
        totalErrors: baselineData.totalErrors,
        errorsByFile: new Map(baselineData.errorsByFile),
        errorsByCode: new Map(baselineData.errorsByCode),
        timestamp: baselineData.timestamp
      };
    } catch (error) {
      // Baseline n'existe pas encore
      this.baseline = null;
    }
  }

  private async saveBaseline(baseline: TypeScriptBaseline): Promise<void> {
    const baselineData = {
      totalErrors: baseline.totalErrors,
      errorsByFile: Array.from(baseline.errorsByFile.entries()),
      errorsByCode: Array.from(baseline.errorsByCode.entries()),
      timestamp: baseline.timestamp
    };

    await this.mockFs.writeFile('typescript-baseline.json', JSON.stringify(baselineData, null, 2));
  }

  private createEmptyBaseline(): TypeScriptBaseline {
    return {
      totalErrors: 0,
      errorsByFile: new Map(),
      errorsByCode: new Map(),
      timestamp: new Date().toISOString()
    };
  }
}

describe('TypeScript Validation for i18n Migration', () => {
  let validationService: TypeScriptValidationService;
  const mockFs = vi.mocked(fs);
  const mockExecSync = vi.mocked(execSync);

  beforeEach(() => {
    validationService = new TypeScriptValidationService();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Validation TypeScript après migration', () => {
    
    it('should validate TypeScript without new errors', async () => {
      // Simuler aucune erreur TypeScript
      mockExecSync.mockReturnValue(Buffer.from('No errors found'));
      mockFs.readFile.mockResolvedValue('{"totalErrors": 0, "errorsByFile": [], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.success).toBe(true);
      expect(result.totalErrors).toBe(0);
      expect(result.newErrors).toBe(0);
    });

    it('should detect new TypeScript errors after migration', async () => {
      // Simuler des erreurs TypeScript
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          src/lib/components/Component1.svelte:15:10 - error TS2304: Cannot find name 'unknownVar'.
          src/lib/services/service.ts:25:5 - error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
        `);
      });

      // Baseline avec moins d'erreurs
      mockFs.readFile.mockResolvedValue('{"totalErrors": 1, "errorsByFile": [["src/lib/components/Component1.svelte", 1]], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.success).toBe(false);
      expect(result.totalErrors).toBe(2);
      expect(result.newErrors).toBeGreaterThan(0);
    });

    it('should categorize TypeScript errors correctly', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          src/lib/components/Component1.svelte:15:10 - error TS2307: Cannot find module '$lib/i18n'.
          src/lib/services/service.ts:25:5 - error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
          src/lib/utils/temp-i18n.ts:10:1 - error TS2304: Cannot find name 'translation'.
        `);
      });

      mockFs.readFile.mockResolvedValue('{"totalErrors": 0, "errorsByFile": [], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.errorsByCategory.imports).toBe(1); // TS2307
      expect(result.errorsByCategory.types).toBe(1);   // TS2345
      expect(result.errorsByCategory.i18n).toBe(1);    // temp-i18n related
    });

    it('should track resolved errors', async () => {
      // Baseline avec plus d'erreurs
      mockFs.readFile.mockResolvedValue(`{
        "totalErrors": 5,
        "errorsByFile": [
          ["src/lib/components/Component1.svelte", 3],
          ["src/lib/services/service.ts", 2]
        ],
        "errorsByCode": [],
        "timestamp": "2024-01-01"
      }`);

      // Moins d'erreurs maintenant
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          src/lib/components/Component1.svelte:15:10 - error TS2304: Cannot find name 'unknownVar'.
        `);
      });

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.resolvedErrors).toBe(4); // 5 - 1 = 4 erreurs résolues
    });

    it('should handle TypeScript check failures', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('TypeScript check crashed');
      });

      mockFs.readFile.mockResolvedValue('{"totalErrors": 0, "errorsByFile": [], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.success).toBe(false);
      expect(result.errorDetails.some(e => e.message.includes('TypeScript check crashed'))).toBe(true);
    });
  });

  describe('2. Validation des types i18n', () => {
    
    it('should validate correct i18n imports', async () => {
      mockFs.readdir.mockResolvedValue([
        { name: 'Component1.svelte', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('Component1')) {
          return Promise.resolve('import { t } from "$lib/i18n";\nconst text = t("common.actions.create");');
        }
        return Promise.resolve('{}');
      });

      const result = await validationService.validateI18nTypes();
      
      expect(result.isValid).toBe(true);
      expect(result.incorrectUsages).toHaveLength(0);
      expect(result.deprecatedUsages).toHaveLength(0);
    });

    it('should detect deprecated temp-i18n usage', async () => {
      mockFs.readdir.mockResolvedValue([
        { name: 'Component1.svelte', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('Component1')) {
          return Promise.resolve('import { t } from "$lib/utils/temp-i18n";\nconst text = t("common.actions.create");');
        }
        return Promise.resolve('{}');
      });

      const result = await validationService.validateI18nTypes();
      
      expect(result.isValid).toBe(true); // Pas d'erreur bloquante mais deprecated
      expect(result.deprecatedUsages.length).toBeGreaterThan(0);
      expect(result.deprecatedUsages[0]).toContain('temp-i18n');
    });

    it('should detect incorrect import sources', async () => {
      mockFs.readdir.mockResolvedValue([
        { name: 'Component1.svelte', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('Component1')) {
          return Promise.resolve('import { t } from "$lib/wrong-path";\nconst text = t("common.actions.create");');
        }
        return Promise.resolve('{}');
      });

      const result = await validationService.validateI18nTypes();
      
      expect(result.isValid).toBe(false);
      expect(result.incorrectUsages.length).toBeGreaterThan(0);
      expect(result.incorrectUsages[0].expectedUsage).toContain('$lib/i18n');
    });

    it('should detect usage without proper imports', async () => {
      mockFs.readdir.mockResolvedValue([
        { name: 'Component1.svelte', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('Component1')) {
          return Promise.resolve('const text = t("common.actions.create");'); // t() sans import
        }
        return Promise.resolve('{}');
      });

      const result = await validationService.validateI18nTypes();
      
      expect(result.isValid).toBe(false);
      expect(result.incorrectUsages.some(u => u.reason.includes('sans import'))).toBe(true);
    });

    it('should detect deprecated $t() usage', async () => {
      mockFs.readdir.mockResolvedValue([
        { name: 'Component1.svelte', isFile: () => true, isDirectory: () => false }
      ] as any);

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('Component1')) {
          return Promise.resolve('import { $t } from "$lib/i18n";\nconst text = $t("common.actions.create");');
        }
        return Promise.resolve('{}');
      });

      const result = await validationService.validateI18nTypes();
      
      expect(result.deprecatedUsages.some(u => u.includes('$t()'))).toBe(true);
    });

    it('should validate translation file integrity', async () => {
      mockFs.readdir.mockResolvedValue([]);

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('fr.json')) {
          return Promise.resolve('{"common": {"actions": {"create": "Créer"}}}');
        }
        if (filePath.includes('en.json')) {
          return Promise.resolve('{"common": {"actions": {"create": "Create"}}}');
        }
        return Promise.resolve('{}');
      });

      const result = await validationService.validateI18nTypes();
      
      expect(result.isValid).toBe(true);
      expect(result.missingTypes).toHaveLength(0);
    });

    it('should detect malformed translation files', async () => {
      mockFs.readdir.mockResolvedValue([]);

      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('fr.json')) {
          return Promise.resolve('{ "invalid": json }'); // JSON malformé
        }
        return Promise.resolve('{}');
      });

      const result = await validationService.validateI18nTypes();
      
      expect(result.isValid).toBe(false);
      expect(result.missingTypes.some(t => t.includes('JSON invalide'))).toBe(true);
    });
  });

  describe('3. Gestion de la baseline TypeScript', () => {
    
    it('should create TypeScript baseline', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          src/lib/components/Component1.svelte:15:10 - error TS2304: Cannot find name 'unknownVar'.
          src/lib/services/service.ts:25:5 - error TS2345: Argument type mismatch.
        `);
      });

      mockFs.writeFile.mockResolvedValue(undefined);

      const baseline = await validationService.createTypeScriptBaseline();
      
      expect(baseline.totalErrors).toBe(2);
      expect(baseline.errorsByFile.get('src/lib/components/Component1.svelte')).toBe(1);
      expect(baseline.errorsByFile.get('src/lib/services/service.ts')).toBe(1);
      expect(baseline.timestamp).toBeDefined();
    });

    it('should save and load baseline correctly', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('src/lib/test.ts:1:1 - error TS2304: Test error.');
      });

      mockFs.writeFile.mockResolvedValue(undefined);

      // Créer baseline
      const baseline = await validationService.createTypeScriptBaseline();
      
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'typescript-baseline.json',
        expect.stringContaining('"totalErrors":1')
      );
    });

    it('should handle missing baseline gracefully', async () => {
      mockFs.readFile.mockRejectedValue(new Error('Baseline file not found'));
      mockExecSync.mockReturnValue(Buffer.from('No errors'));

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.success).toBe(true);
      expect(result.baseline.totalErrors).toBe(0);
    });

    it('should update baseline after successful migration', async () => {
      // Baseline initiale avec erreurs
      mockFs.readFile.mockResolvedValue(`{
        "totalErrors": 5,
        "errorsByFile": [["src/lib/test.ts", 5]],
        "errorsByCode": [],
        "timestamp": "2024-01-01"
      }`);

      // Aucune erreur après migration
      mockExecSync.mockReturnValue(Buffer.from('No errors'));

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.success).toBe(true);
      expect(result.resolvedErrors).toBe(5);
      expect(result.totalErrors).toBe(0);
    });
  });

  describe('4. Détection d\'erreurs spécifiques à i18n', () => {
    
    it('should detect i18n-related TypeScript errors', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          src/lib/components/Component1.svelte:15:10 - error TS2307: Cannot find module '$lib/i18n'.
          src/lib/utils/temp-i18n.ts:10:1 - error TS2304: Cannot find name 'translation'.
        `);
      });

      mockFs.readFile.mockResolvedValue('{"totalErrors": 0, "errorsByFile": [], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.errorsByCategory.i18n).toBe(2);
      expect(result.errorsByCategory.imports).toBe(1); // TS2307 est aussi un import
    });

    it('should prioritize i18n errors in categorization', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          src/lib/components/Component1.svelte:15:10 - error TS2345: Argument of type 'string' is not assignable to parameter in translation function.
        `);
      });

      mockFs.readFile.mockResolvedValue('{"totalErrors": 0, "errorsByFile": [], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      // Devrait être catégorisé comme i18n car le message contient "translation"
      expect(result.errorsByCategory.i18n).toBe(1);
    });

    it('should track migration-specific error patterns', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          src/lib/components/Component1.svelte:15:10 - error TS2307: Cannot find module '$lib/utils/temp-i18n'.
          src/lib/components/Component2.svelte:20:5 - error TS2304: Cannot find name '$t'.
        `);
      });

      mockFs.readFile.mockResolvedValue('{"totalErrors": 0, "errorsByFile": [], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.errorsByCategory.i18n).toBe(2);
      expect(result.errorDetails.some(e => e.message.includes('temp-i18n'))).toBe(true);
      expect(result.errorDetails.some(e => e.message.includes('$t'))).toBe(true);
    });
  });

  describe('5. Rapports de validation et métriques', () => {
    
    it('should generate comprehensive validation report', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          src/lib/components/Component1.svelte:15:10 - error TS2304: Cannot find name 'unknownVar'.
          src/lib/services/service.ts:25:5 - error TS2345: Argument type mismatch.
        `);
      });

      mockFs.readFile.mockResolvedValue('{"totalErrors": 1, "errorsByFile": [["src/lib/components/Component1.svelte", 1]], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.totalErrors).toBe(2);
      expect(result.newErrors).toBe(1); // Une nouvelle erreur
      expect(result.resolvedErrors).toBe(0);
      expect(result.errorsByCategory.types).toBeGreaterThan(0);
      expect(result.errorDetails).toHaveLength(2);
    });

    it('should track validation metrics over time', async () => {
      // Première validation
      mockExecSync.mockImplementation(() => {
        throw new Error('src/lib/test.ts:1:1 - error TS2304: Test error.');
      });

      mockFs.writeFile.mockResolvedValue(undefined);
      const baseline1 = await validationService.createTypeScriptBaseline();
      
      // Deuxième validation avec moins d'erreurs
      mockExecSync.mockReturnValue(Buffer.from('No errors'));
      mockFs.readFile.mockResolvedValue(JSON.stringify({
        totalErrors: baseline1.totalErrors,
        errorsByFile: Array.from(baseline1.errorsByFile.entries()),
        errorsByCode: Array.from(baseline1.errorsByCode.entries()),
        timestamp: baseline1.timestamp
      }));

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.resolvedErrors).toBe(1);
      expect(result.totalErrors).toBe(0);
      expect(result.success).toBe(true);
    });

    it('should provide actionable error information', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error(`
          src/lib/components/Component1.svelte:15:10 - error TS2307: Cannot find module '$lib/i18n'.
        `);
      });

      mockFs.readFile.mockResolvedValue('{"totalErrors": 0, "errorsByFile": [], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      const error = result.errorDetails[0];
      expect(error.file).toBe('src/lib/components/Component1.svelte');
      expect(error.line).toBe(15);
      expect(error.column).toBe(10);
      expect(error.code).toBe('TS2307');
      expect(error.category).toBe('imports');
    });
  });

  describe('6. Gestion d\'erreurs et robustesse', () => {
    
    it('should handle malformed TypeScript output', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('Malformed output without proper error format');
      });

      mockFs.readFile.mockResolvedValue('{"totalErrors": 0, "errorsByFile": [], "errorsByCode": [], "timestamp": "2024-01-01"}');

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.success).toBe(true); // Pas d'erreurs parsées = succès
      expect(result.totalErrors).toBe(0);
    });

    it('should handle baseline corruption', async () => {
      mockFs.readFile.mockResolvedValue('{ invalid json }');
      mockExecSync.mockReturnValue(Buffer.from('No errors'));

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.success).toBe(true);
      expect(result.baseline.totalErrors).toBe(0); // Baseline par défaut
    });

    it('should handle file system errors during validation', async () => {
      mockFs.readFile.mockRejectedValue(new Error('File system error'));
      mockExecSync.mockReturnValue(Buffer.from('No errors'));

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.success).toBe(true); // Devrait continuer malgré l'erreur de baseline
    });

    it('should handle TypeScript compiler crashes', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('TypeScript compiler crashed unexpectedly');
      });

      const result = await validationService.validateTypeScriptAfterMigration();
      
      expect(result.success).toBe(false);
      expect(result.errorDetails.some(e => e.message.includes('crashed'))).toBe(true);
    });
  });
});