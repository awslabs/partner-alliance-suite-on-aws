# Design Document - Système de Gestion des Traductions i18n

## Overview

Ce document définit l'architecture technique du système de gestion des traductions i18n. Le système utilise une approche modulaire avec des scripts TypeScript dédiés pour garantir la sécurité et la cohérence des opérations sur les fichiers de traduction.

## Architecture

### Structure Modulaire par Domaine

```
frontend/src/lib/i18n/
├── locales/
│   ├── fr/
│   │   ├── common.json           # Traductions communes (actions, states, messages)
│   │   ├── navigation.json       # Navigation et breadcrumbs
│   │   ├── customerReferences.json
│   │   ├── businessPlans.json
│   │   ├── packagedOfferings.json
│   │   ├── apnDesignations.json
│   │   └── workingBackwards.json
│   ├── en/
│   │   ├── common.json
│   │   ├── navigation.json
│   │   ├── customerReferences.json
│   │   └── ... (même structure)
│   └── index.ts                  # Assembly automatique des modules
├── scripts/
│   ├── add-key.ts
│   ├── update-key.ts
│   ├── remove-key.ts
│   ├── find-missing.ts
│   ├── find-hardcoded.ts
│   ├── coverage-report.ts
│   ├── migrate-keys.ts
│   └── utils/
│       ├── file-manager.ts
│       ├── key-parser.ts
│       └── validation.ts
└── types/
    └── translation-types.ts
```

## Components and Interfaces

### Core Types

```typescript
// translation-types.ts
export interface TranslationFile {
  [key: string]: string | TranslationFile;
}

export interface DomainTranslations {
  [domain: string]: TranslationFile;
}

export interface LanguageTranslations {
  [language: string]: DomainTranslations;
}

export interface TranslationKey {
  path: string;           // "domains.customerReferences.card.title"
  domain: string;         // "customerReferences"
  section: string[];      // ["card", "title"]
  fullPath: string[];     // ["domains", "customerReferences", "card", "title"]
}

export interface MissingTranslation {
  key: string;
  file: string;
  line: number;
  context: string;
}

export interface HardcodedText {
  text: string;
  file: string;
  line: number;
  context: string;
  isUserFacing: boolean;
}

export interface CoverageReport {
  domains: {
    [domain: string]: {
      [language: string]: {
        totalKeys: number;
        missingKeys: string[];
        completionPercentage: number;
      };
    };
  };
  summary: {
    totalDomains: number;
    totalLanguages: number;
    overallCompletion: number;
  };
}
```

### File Manager Utility

```typescript
// utils/file-manager.ts
export class TranslationFileManager {
  private readonly localesPath = 'frontend/src/lib/i18n/locales';
  
  async loadDomainTranslations(domain: string, language: string): Promise<TranslationFile>;
  async saveDomainTranslations(domain: string, language: string, translations: TranslationFile): Promise<void>;
  async getAllDomains(): Promise<string[]>;
  async getAllLanguages(): Promise<string[]>;
  async backupFiles(timestamp: string): Promise<void>;
  async validateJsonSyntax(filePath: string): Promise<boolean>;
  private preserveEncoding(content: string): string;
  private formatJson(obj: any): string;
}
```

### Key Parser Utility

```typescript
// utils/key-parser.ts
export class TranslationKeyParser {
  parseKeyPath(keyPath: string): TranslationKey;
  buildKeyPath(domain: string, sections: string[]): string;
  extractDomainFromKey(keyPath: string): string;
  validateKeyFormat(keyPath: string): boolean;
  convertFrenchKeyToEnglish(frenchKey: string): string;
  findKeyInObject(obj: TranslationFile, sections: string[]): any;
  setKeyInObject(obj: TranslationFile, sections: string[], value: string): void;
  removeKeyFromObject(obj: TranslationFile, sections: string[]): boolean;
}
```

### Assembly System

```typescript
// locales/index.ts
export class TranslationAssembler {
  private cache: Map<string, LanguageTranslations> = new Map();
  
  async assembleLanguage(language: string): Promise<DomainTranslations>;
  async assembleAllLanguages(): Promise<LanguageTranslations>;
  invalidateCache(): void;
  private loadDomainFiles(language: string): Promise<DomainTranslations>;
  private mergeTranslations(translations: DomainTranslations[]): DomainTranslations;
}

// Export pour compatibilité avec le système existant
export const translations = await new TranslationAssembler().assembleAllLanguages();
```

## Data Models

### Translation File Structure

Chaque fichier de domaine suit cette structure :

```json
{
  "_metadata": {
    "domain": "customerReferences",
    "version": "1.0.0",
    "lastUpdated": "2024-01-15T10:30:00Z",
    "maintainer": "i18n-scripts"
  },
  "title": "Customer References",
  "description": "Manage your customer references and testimonials",
  "card": {
    "title": "Reference Title",
    "client": "Client",
    "project": "Project",
    "description": "Description",
    "results": "Results",
    "testimonial": "Testimonial",
    "visibility": "Visibility",
    "public": "Public",
    "private": "Private",
    "createdAt": "Created on",
    "updatedAt": "Updated on",
    "viewDetails": "View details",
    "edit": "Edit",
    "delete": "Delete"
  },
  "list": {
    "title": "Customer References List",
    "empty": "No customer references found",
    "loading": "Loading customer references...",
    "error": "Error loading customer references"
  },
  "messages": {
    "createSuccess": "Customer reference created successfully",
    "updateSuccess": "Customer reference updated successfully",
    "deleteSuccess": "Customer reference deleted successfully",
    "deleteConfirm": "Are you sure you want to delete this customer reference?",
    "notFound": "Customer reference not found",
    "retry": "Retry"
  }
}
```

## Error Handling

### Validation Strategy

```typescript
// utils/validation.ts
export class TranslationValidator {
  validateJsonSyntax(content: string): ValidationResult;
  validateKeyFormat(keyPath: string): ValidationResult;
  validateTranslationStructure(translations: TranslationFile): ValidationResult;
  validateLanguageConsistency(allLanguages: LanguageTranslations): ValidationResult;
  detectEncodingIssues(content: string): ValidationResult;
  
  interface ValidationResult {
    isValid: boolean;
    errors: ValidationError[];
    warnings: ValidationWarning[];
  }
}
```

### Backup and Recovery

```typescript
// Backup automatique avant chaque opération
export class BackupManager {
  async createBackup(operation: string): Promise<string>;
  async restoreFromBackup(backupId: string): Promise<void>;
  async listBackups(): Promise<BackupInfo[]>;
  async cleanOldBackups(maxAge: number): Promise<void>;
  
  interface BackupInfo {
    id: string;
    timestamp: Date;
    operation: string;
    files: string[];
  }
}
```

## Testing Strategy

### Unit Tests Structure

```typescript
// scripts/__tests__/
├── add-key.test.ts
├── update-key.test.ts
├── remove-key.test.ts
├── find-missing.test.ts
├── find-hardcoded.test.ts
├── coverage-report.test.ts
├── utils/
│   ├── file-manager.test.ts
│   ├── key-parser.test.ts
│   └── validation.test.ts
└── fixtures/
    ├── sample-translations/
    └── test-source-files/
```

### Test Categories

1. **Unit Tests**: Chaque utilitaire et script individuellement
2. **Integration Tests**: Workflow complet d'ajout/modification/suppression
3. **Validation Tests**: Syntaxe JSON, encodage UTF-8, cohérence
4. **Migration Tests**: Conversion des fichiers existants
5. **Assembly Tests**: Fusion des modules en mémoire

### Mock Strategy

```typescript
// Test avec fichiers temporaires
export class TestFileManager extends TranslationFileManager {
  constructor(private testDir: string) {
    super();
  }
  
  // Override methods to use test directory
  protected get localesPath() {
    return this.testDir;
  }
}
```

## CLI Scripts Implementation

### Script Architecture

Chaque script CLI suit cette structure :

```typescript
// scripts/add-key.ts
import { Command } from 'commander';
import { TranslationFileManager } from './utils/file-manager';
import { TranslationKeyParser } from './utils/key-parser';
import { BackupManager } from './utils/backup-manager';

const program = new Command();

program
  .name('i18n-add-key')
  .description('Add a new translation key to all language files')
  .argument('<key>', 'Translation key path (e.g., domains.customerReferences.card.title)')
  .argument('<french>', 'French translation')
  .argument('<english>', 'English translation')
  .option('--domain <domain>', 'Specific domain to add to')
  .option('--dry-run', 'Show what would be changed without making changes')
  .action(async (key, french, english, options) => {
    try {
      const backupManager = new BackupManager();
      const fileManager = new TranslationFileManager();
      const keyParser = new TranslationKeyParser();
      
      // Validate inputs
      if (!keyParser.validateKeyFormat(key)) {
        throw new Error(`Invalid key format: ${key}`);
      }
      
      // Create backup
      const backupId = await backupManager.createBackup('add-key');
      console.log(`Backup created: ${backupId}`);
      
      // Parse key
      const parsedKey = keyParser.parseKeyPath(key);
      
      // Add to all languages
      await addKeyToAllLanguages(parsedKey, { fr: french, en: english });
      
      console.log(`✅ Key added successfully: ${key}`);
      
    } catch (error) {
      console.error(`❌ Error adding key: ${error.message}`);
      process.exit(1);
    }
  });

program.parse();
```

### Package.json Scripts

```json
{
  "scripts": {
    "i18n:add": "tsx frontend/src/lib/i18n/scripts/add-key.ts",
    "i18n:update": "tsx frontend/src/lib/i18n/scripts/update-key.ts",
    "i18n:remove": "tsx frontend/src/lib/i18n/scripts/remove-key.ts",
    "i18n:list": "tsx frontend/src/lib/i18n/scripts/list-keys.ts",
    "i18n:coverage": "tsx frontend/src/lib/i18n/scripts/coverage-report.ts",
    "i18n:find-missing": "tsx frontend/src/lib/i18n/scripts/find-missing.ts",
    "i18n:find-hardcoded": "tsx frontend/src/lib/i18n/scripts/find-hardcoded.ts",
    "i18n:migrate": "tsx frontend/src/lib/i18n/scripts/migrate-keys.ts",
    "i18n:help": "echo 'Available i18n commands: add, update, remove, list, coverage, find-missing, find-hardcoded, migrate'"
  }
}
```

## Migration Strategy

### Phase 1: Script Development

1. Créer la structure de base des utilitaires
2. Implémenter les scripts CLI principaux
3. Ajouter les tests unitaires
4. Valider avec des fichiers de test

### Phase 2: Migration des Données

1. Analyser les fichiers existants (fr.json, en.json)
2. Extraire les domaines automatiquement
3. Créer les fichiers modulaires
4. Valider la cohérence des données migrées

### Phase 3: Assembly System

1. Implémenter le système d'assemblage en mémoire
2. Modifier le système i18n existant pour utiliser l'assemblage
3. Tester la compatibilité avec le code existant
4. Optimiser les performances de chargement

### Phase 4: Advanced Features

1. Implémenter la détection des clés manquantes
2. Ajouter la détection des textes en dur
3. Créer le système de rapport de couverture
4. Ajouter la conversion des clés françaises vers anglais

## Performance Considerations

### Assembly Optimization

```typescript
// Lazy loading des domaines
export class OptimizedTranslationAssembler {
  private domainCache: Map<string, Map<string, TranslationFile>> = new Map();
  
  async getDomainTranslations(domain: string, language: string): Promise<TranslationFile> {
    const cacheKey = `${domain}-${language}`;
    if (!this.domainCache.has(cacheKey)) {
      const translations = await this.loadDomainFile(domain, language);
      this.domainCache.set(cacheKey, translations);
    }
    return this.domainCache.get(cacheKey)!;
  }
  
  // Preload des domaines critiques au démarrage
  async preloadCriticalDomains(): Promise<void> {
    const criticalDomains = ['common', 'navigation'];
    const languages = await this.getAllLanguages();
    
    await Promise.all(
      criticalDomains.flatMap(domain =>
        languages.map(lang => this.getDomainTranslations(domain, lang))
      )
    );
  }
}
```

### File I/O Optimization

- Utilisation de `fs.promises` pour les opérations asynchrones
- Cache en mémoire pour éviter les lectures répétées
- Validation incrémentale (seulement les fichiers modifiés)
- Compression des backups pour économiser l'espace

## Security Considerations

### Input Validation

```typescript
// Validation stricte des entrées utilisateur
export class SecurityValidator {
  validateKeyPath(keyPath: string): boolean {
    // Empêcher les path traversal
    if (keyPath.includes('..') || keyPath.includes('/') || keyPath.includes('\\')) {
      return false;
    }
    
    // Valider le format des clés
    const keyRegex = /^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)*$/;
    return keyRegex.test(keyPath);
  }
  
  sanitizeTranslationValue(value: string): string {
    // Échapper les caractères dangereux mais préserver les caractères UTF-8
    return value
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
  }
}
```

### File System Security

- Validation des chemins de fichiers
- Permissions de lecture/écriture limitées au répertoire i18n
- Backup chiffré des fichiers sensibles
- Audit trail des modifications

Cette architecture garantit un système robuste, sécurisé et performant pour la gestion des traductions i18n.