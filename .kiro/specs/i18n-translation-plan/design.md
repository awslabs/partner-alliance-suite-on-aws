# Design Document - Plan de Traduction i18n

## Overview

Ce document présente la conception technique pour la traduction complète de l'application Partner Alliance Suite on AWS. La solution s'appuie sur le système svelte-i18n existant et propose une approche structurée pour identifier, organiser et remplacer tous les textes codés en dur par un système de traduction dynamique et extensible.

## Architecture

### Architecture Globale du Système i18n

```mermaid
graph TB
    A[Application Svelte] --> B[svelte-i18n Store]
    B --> C[Locale Manager]
    C --> D[Translation Files]
    D --> E[fr.json]
    D --> F[en.json]
    D --> G[Future Languages]
    
    H[Translation Tools] --> I[Audit Script]
    H --> J[Validation Script]
    H --> K[Generation Script]
    
    L[Development Workflow] --> M[Feature Development]
    M --> N[Translation Keys]
    N --> O[Validation]
    O --> P[Tests]
```

### Structure des Fichiers de Traduction

```
frontend/src/lib/i18n/
├── index.ts                    # Configuration principale
├── locales/
│   ├── fr.json                # Traductions françaises (langue de référence)
│   ├── en.json                # Traductions anglaises
│   └── [future-lang].json     # Futures langues
├── tools/
│   ├── audit.ts               # Script d'audit des textes codés en dur
│   ├── validate.ts            # Script de validation des traductions
│   ├── generate.ts            # Script de génération de clés manquantes
│   └── extract.ts             # Script d'extraction de nouvelles clés
└── types/
    └── translations.ts         # Types TypeScript pour les traductions
```

## Components and Interfaces

### 1. Enhanced Translation Manager

```typescript
// frontend/src/lib/i18n/translation-manager.ts
export interface TranslationContext {
  type: 'title' | 'action' | 'description' | 'error' | 'placeholder' | 'tooltip';
  maxLength?: number;
  component?: string;
  domain?: string;
}

export interface TranslationKey {
  key: string;
  context: TranslationContext;
  defaultValue: string;
  interpolations?: string[];
}

export class TranslationManager {
  // Enregistrer une nouvelle clé avec contexte
  static registerKey(key: string, context: TranslationContext): void;
  
  // Valider qu'une clé existe dans toutes les langues
  static validateKey(key: string): boolean;
  
  // Obtenir les métadonnées d'une clé
  static getKeyMetadata(key: string): TranslationContext | null;
  
  // Générer des clés manquantes
  static generateMissingKeys(): Promise<void>;
}
```

### 2. Enhanced Locale Configuration

```typescript
// frontend/src/lib/i18n/config.ts
export interface LocaleConfig {
  code: string;
  name: string;
  flag: string;
  fallback?: string;
  rtl?: boolean;
  dateFormat?: string;
  numberFormat?: Intl.NumberFormatOptions;
}

export const SUPPORTED_LOCALES: LocaleConfig[] = [
  {
    code: 'fr',
    name: 'Français',
    flag: '🇫🇷',
    dateFormat: 'dd/MM/yyyy',
    numberFormat: { locale: 'fr-FR' }
  },
  {
    code: 'en',
    name: 'English',
    flag: '🇺🇸',
    fallback: 'fr',
    dateFormat: 'MM/dd/yyyy',
    numberFormat: { locale: 'en-US' }
  }
];
```

### 3. Translation Audit System

```typescript
// frontend/src/lib/i18n/tools/audit.ts
export interface HardcodedText {
  file: string;
  line: number;
  column: number;
  text: string;
  context: 'template' | 'script' | 'attribute';
  suggestedKey?: string;
  domain?: string;
}

export interface AuditReport {
  totalFiles: number;
  totalTexts: number;
  textsByDomain: Record<string, HardcodedText[]>;
  textsByType: Record<string, HardcodedText[]>;
  estimatedKeys: number;
}

export class TranslationAuditor {
  // Scanner tous les fichiers pour les textes codés en dur
  static async auditProject(): Promise<AuditReport>;
  
  // Scanner un fichier spécifique
  static async auditFile(filePath: string): Promise<HardcodedText[]>;
  
  // Générer des suggestions de clés
  static generateKeySuggestions(texts: HardcodedText[]): void;
  
  // Exporter le rapport en différents formats
  static exportReport(report: AuditReport, format: 'json' | 'csv' | 'html'): string;
}
```

### 4. Translation Validation System

```typescript
// frontend/src/lib/i18n/tools/validate.ts
export interface ValidationError {
  type: 'missing_key' | 'missing_translation' | 'orphaned_key' | 'interpolation_mismatch' | 'context_mismatch';
  key: string;
  locale?: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface ValidationReport {
  errors: ValidationError[];
  warnings: ValidationError[];
  info: ValidationError[];
  summary: {
    totalKeys: number;
    translatedKeys: Record<string, number>;
    completeness: Record<string, number>;
  };
}

export class TranslationValidator {
  // Valider toutes les traductions
  static async validateAll(): Promise<ValidationReport>;
  
  // Valider une langue spécifique
  static async validateLocale(locale: string): Promise<ValidationError[]>;
  
  // Valider la cohérence entre langues
  static async validateConsistency(): Promise<ValidationError[]>;
  
  // Valider les interpolations
  static validateInterpolations(key: string, translations: Record<string, string>): ValidationError[];
}
```

### 5. Enhanced Translation Files Structure

```json
// Structure hiérarchique des fichiers de traduction
{
  "meta": {
    "version": "1.0.0",
    "lastUpdated": "2024-01-01T00:00:00Z",
    "completeness": 100
  },
  "common": {
    "actions": {
      "create": "Créer",
      "edit": "Modifier", 
      "delete": "Supprimer",
      "save": "Sauvegarder",
      "cancel": "Annuler",
      "back": "Retour",
      "close": "Fermer",
      "confirm": "Confirmer",
      "export": "Exporter"
    },
    "states": {
      "loading": "Chargement...",
      "error": "Erreur",
      "success": "Succès",
      "empty": "Aucun élément",
      "notFound": "Non trouvé"
    },
    "forms": {
      "required": "Ce champ est requis",
      "invalid": "Format invalide",
      "tooShort": "Trop court (minimum {min} caractères)",
      "tooLong": "Trop long (maximum {max} caractères)"
    }
  },
  "navigation": {
    "main": {
      "dashboard": "Tableau de bord",
      "portfolio": "Portfolio",
      "plan": "Plan"
    },
    "breadcrumbs": {
      "dashboard": "Tableau de bord",
      "detail": "Détail",
      "edit": "Modifier",
      "create": "Créer"
    }
  },
  "domains": {
    "businessPlan": {
      "title": "Business Plans",
      "create": "Nouveau Business Plan",
      "fields": {
        "title": "Titre",
        "description": "Description",
        "status": "Statut"
      },
      "tabs": {
        "overview": "Vue d'ensemble",
        "swot": "Analyse SWOT",
        "matrix": "Matrice de solutions",
        "roadmap": "Feuille de route"
      }
    },
    "swot": {
      "title": "Analyse SWOT",
      "categories": {
        "strengths": "Forces",
        "weaknesses": "Faiblesses", 
        "opportunities": "Opportunités",
        "threats": "Menaces"
      },
      "fields": {
        "item": "Élément",
        "description": "Description",
        "actionPlan": "Plan d'action"
      }
    }
  }
}
```

## Data Models

### Translation Key Registry

```typescript
// frontend/src/lib/i18n/types/registry.ts
export interface TranslationKeyRegistry {
  [key: string]: {
    context: TranslationContext;
    usedIn: string[]; // Liste des fichiers utilisant cette clé
    lastUpdated: string;
    translations: Record<string, string>;
    metadata?: {
      maxLength?: number;
      pluralizable?: boolean;
      interpolations?: string[];
      description?: string;
    };
  };
}
```

### Translation File Schema

```typescript
// frontend/src/lib/i18n/types/schema.ts
export interface TranslationFile {
  meta: {
    version: string;
    lastUpdated: string;
    completeness: number;
    locale: string;
  };
  common: CommonTranslations;
  navigation: NavigationTranslations;
  domains: DomainTranslations;
  [key: string]: any; // Extensibilité pour futures sections
}

export interface CommonTranslations {
  actions: Record<string, string>;
  states: Record<string, string>;
  forms: Record<string, string>;
  messages: Record<string, string>;
}
```

## Error Handling

### Translation Error Handling Strategy

```typescript
// frontend/src/lib/i18n/error-handler.ts
export class TranslationErrorHandler {
  // Gérer les clés manquantes
  static handleMissingKey(key: string, locale: string): string {
    console.warn(`Missing translation key: ${key} for locale: ${locale}`);
    
    // Essayer la langue de fallback
    const fallbackTranslation = this.getFallbackTranslation(key);
    if (fallbackTranslation) {
      return fallbackTranslation;
    }
    
    // Retourner la clé avec un indicateur visuel en développement
    return process.env.NODE_ENV === 'development' 
      ? `[MISSING: ${key}]`
      : key.split('.').pop() || key;
  }
  
  // Gérer les erreurs d'interpolation
  static handleInterpolationError(key: string, params: any, error: Error): string {
    console.error(`Interpolation error for key ${key}:`, error);
    return this.getFallbackTranslation(key) || key;
  }
  
  // Gérer les erreurs de chargement de fichier
  static handleFileLoadError(locale: string, error: Error): void {
    console.error(`Failed to load translations for ${locale}:`, error);
    // Utiliser les traductions en cache ou la langue de fallback
  }
}
```

### Fallback System

```mermaid
graph TD
    A[Translation Request] --> B{Key exists in current locale?}
    B -->|Yes| C[Return Translation]
    B -->|No| D{Key exists in fallback locale?}
    D -->|Yes| E[Return Fallback Translation]
    D -->|No| F{Development Mode?}
    F -->|Yes| G[Return [MISSING: key]]
    F -->|No| H[Return Key Name]
```

## Testing Strategy

### 1. Translation Unit Tests

```typescript
// frontend/src/lib/i18n/tests/translations.test.ts
describe('Translation System', () => {
  describe('Key Validation', () => {
    it('should have all keys in both languages', async () => {
      const validator = new TranslationValidator();
      const report = await validator.validateAll();
      
      expect(report.errors.filter(e => e.type === 'missing_translation')).toHaveLength(0);
    });
    
    it('should have consistent interpolation parameters', async () => {
      const validator = new TranslationValidator();
      const errors = await validator.validateInterpolations();
      
      expect(errors).toHaveLength(0);
    });
  });
  
  describe('Fallback System', () => {
    it('should fallback to French when English translation is missing', () => {
      // Test du système de fallback
    });
  });
});
```

### 2. Component Translation Tests

```typescript
// Tests pour vérifier que les composants utilisent les traductions
describe('Component Translations', () => {
  it('should display translated text in French', async () => {
    locale.set('fr');
    const component = render(BusinessPlanCard);
    
    expect(component.getByText('Business Plans')).toBeInTheDocument();
  });
  
  it('should display translated text in English', async () => {
    locale.set('en');
    const component = render(BusinessPlanCard);
    
    expect(component.getByText('Business Plans')).toBeInTheDocument();
  });
});
```

### 3. E2E Translation Tests

```typescript
// Tests end-to-end pour vérifier les traductions dans l'interface
describe('E2E Translation Tests', () => {
  it('should change language throughout the application', async () => {
    // Naviguer vers l'application
    // Changer la langue
    // Vérifier que tous les textes sont traduits
  });
});
```

## Implementation Phases

### Phase 1: Infrastructure et Outils (Semaine 1)

1. **Amélioration du système i18n existant**
   - Extension de la configuration svelte-i18n
   - Création des types TypeScript
   - Mise en place du système de fallback

2. **Développement des outils d'audit**
   - Script d'audit des textes codés en dur
   - Script de validation des traductions
   - Script de génération de clés manquantes

3. **Configuration des tests**
   - Tests unitaires pour le système i18n
   - Tests de validation des traductions
   - Configuration CI/CD pour validation automatique

### Phase 2: Audit et Planification (Semaine 2)

1. **Audit complet de l'application**
   - Exécution du script d'audit
   - Analyse des résultats par domaine
   - Estimation du travail de traduction

2. **Extension des fichiers de traduction**
   - Création de la structure hiérarchique complète
   - Ajout de toutes les clés identifiées
   - Traduction initiale en anglais

3. **Validation et tests**
   - Validation de la structure des fichiers
   - Tests de cohérence entre langues
   - Correction des erreurs identifiées

### Phase 3: Traduction par Domaines (Semaines 3-6)

1. **Domaine Common et Navigation (Semaine 3)**
   - Remplacement des textes dans les composants communs
   - Traduction de la navigation principale
   - Traduction des breadcrumbs

2. **Domaine Business Plan et SWOT (Semaine 4)**
   - Traduction du module Business Plan
   - Traduction du module SWOT
   - Tests spécifiques aux domaines

3. **Domaines CVP et Solution Matrix (Semaine 5)**
   - Traduction du module CVP
   - Traduction du module Solution Matrix
   - Validation des exports PPTX traduits

4. **Domaines Portfolio (Customer References, etc.) (Semaine 6)**
   - Traduction des modules portfolio
   - Traduction des formulaires complexes
   - Tests d'intégration complets

### Phase 4: Validation et Optimisation (Semaine 7)

1. **Tests complets**
   - Tests E2E dans les deux langues
   - Validation de performance
   - Tests d'accessibilité

2. **Optimisation**
   - Optimisation des fichiers de traduction
   - Mise en cache côté client
   - Lazy loading des traductions

3. **Documentation**
   - Guide du développeur
   - Guide du traducteur
   - Documentation des outils

## Performance Considerations

### 1. Lazy Loading des Traductions

```typescript
// Chargement paresseux des traductions par domaine
export async function loadDomainTranslations(domain: string, locale: string) {
  const translations = await import(`./locales/${locale}/${domain}.json`);
  return translations.default;
}
```

### 2. Mise en Cache

```typescript
// Cache des traductions côté client
class TranslationCache {
  private cache = new Map<string, any>();
  
  get(key: string): any {
    return this.cache.get(key);
  }
  
  set(key: string, value: any): void {
    this.cache.set(key, value);
  }
  
  clear(): void {
    this.cache.clear();
  }
}
```

### 3. Optimisation des Bundles

- Séparation des traductions par domaine
- Tree-shaking des traductions inutilisées
- Compression des fichiers JSON
- CDN pour les fichiers de traduction

## Security Considerations

### 1. Validation des Entrées

```typescript
// Validation des paramètres d'interpolation
export function sanitizeInterpolationParams(params: Record<string, any>): Record<string, string> {
  const sanitized: Record<string, string> = {};
  
  for (const [key, value] of Object.entries(params)) {
    // Échapper les caractères HTML
    sanitized[key] = String(value).replace(/[<>&"']/g, (char) => {
      const entities: Record<string, string> = {
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&#39;'
      };
      return entities[char];
    });
  }
  
  return sanitized;
}
```

### 2. Protection contre l'Injection

- Validation stricte des clés de traduction
- Échappement automatique des paramètres
- Validation des fichiers de traduction au build

## Monitoring and Maintenance

### 1. Métriques de Traduction

```typescript
// Collecte de métriques sur l'utilisation des traductions
export class TranslationMetrics {
  static trackMissingKey(key: string, locale: string): void {
    // Envoyer la métrique au système de monitoring
  }
  
  static trackTranslationUsage(key: string, locale: string): void {
    // Tracker l'utilisation des traductions
  }
  
  static getUsageReport(): TranslationUsageReport {
    // Générer un rapport d'utilisation
  }
}
```

### 2. Alertes et Monitoring

- Alertes pour les clés manquantes en production
- Monitoring de la performance des traductions
- Rapports automatiques de complétude des traductions

Cette conception fournit une base solide pour implémenter un système de traduction complet, maintenable et performant pour l'application Partner Alliance Suite on AWS.