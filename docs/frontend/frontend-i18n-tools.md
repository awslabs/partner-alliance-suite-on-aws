# Documentation des Outils i18n

## Vue d'Ensemble

Ce document présente tous les outils et scripts développés pour le système d'internationalisation (i18n) de l'application Partner Alliance Suite on AWS. Ces outils automatisent les tâches de maintenance, validation et optimisation des traductions.

## Architecture des Outils

### Structure des Fichiers

```
frontend/src/lib/i18n/
├── tools/                      # Outils de développement
│   ├── audit.ts               # Audit des textes codés en dur
│   ├── validate.ts            # Validation des traductions
│   └── generate.ts            # Génération de clés manquantes
├── scripts/                   # Scripts d'automatisation
│   ├── compress-translations.ts # Compression des fichiers
│   ├── i18n-accessibility-audit.ts # Audit d'accessibilité
│   └── install-hooks.sh       # Installation des hooks Git
└── tests/                     # Tests des outils
    ├── audit.test.ts
    ├── validate.test.ts
    └── integration.test.ts
```

### Scripts NPM Disponibles

```json
{
  "scripts": {
    "i18n:audit": "ts-node src/lib/i18n/tools/audit.ts",
    "i18n:validate": "ts-node src/lib/i18n/tools/validate.ts",
    "i18n:generate": "ts-node src/lib/i18n/tools/generate.ts",
    "i18n:compress": "ts-node src/lib/i18n/scripts/compress-translations.ts",
    "i18n:accessibility": "ts-node scripts/i18n-accessibility-audit.ts",
    "i18n:install-hooks": "bash src/lib/i18n/scripts/install-hooks.sh",
    "i18n:test": "vitest run src/lib/i18n/tests/",
    "i18n:check-all": "npm run i18n:audit && npm run i18n:validate"
  }
}
```

## Outil d'Audit (`audit.ts`)

### Description

L'outil d'audit scanne automatiquement le code source pour identifier tous les textes français codés en dur qui devraient être remplacés par des clés de traduction.

### Fonctionnalités

#### Détection Automatique
- **Textes dans les templates** Svelte (`<h1>Texte</h1>`)
- **Textes dans les scripts** TypeScript (`const title = "Texte"`)
- **Textes dans les attributs** HTML (`placeholder="Texte"`, `alt="Texte"`)
- **Textes dans les breadcrumbs** et navigation
- **Messages d'erreur** et notifications

#### Classification Intelligente
- **Par domaine métier** : business-plan, swot, cvp, etc.
- **Par type d'élément** : actions, labels, messages, etc.
- **Par priorité** : critique, important, mineur

### Utilisation

#### Commande de Base
```bash
npm run i18n:audit
```

#### Options Avancées
```bash
# Audit d'un répertoire spécifique
npm run i18n:audit -- --path=src/routes/dashboard/business-plan

# Audit avec filtre par type
npm run i18n:audit -- --type=template

# Génération de rapport HTML
npm run i18n:audit -- --format=html --output=audit-report.html

# Mode verbose avec détails
npm run i18n:audit -- --verbose

# Exclusion de fichiers
npm run i18n:audit -- --exclude="*.test.ts,*.spec.ts"
```

#### Formats de Sortie
```bash
# JSON (par défaut)
npm run i18n:audit -- --format=json

# CSV pour analyse Excel
npm run i18n:audit -- --format=csv

# HTML avec interface interactive
npm run i18n:audit -- --format=html

# Markdown pour documentation
npm run i18n:audit -- --format=markdown
```

### Exemple de Rapport

```json
{
  "summary": {
    "totalFiles": 45,
    "totalTexts": 127,
    "estimatedKeys": 89,
    "domains": {
      "business-plan": 34,
      "swot": 28,
      "common": 21,
      "navigation": 15
    }
  },
  "findings": [
    {
      "file": "src/routes/dashboard/business-plan/+page.svelte",
      "line": 23,
      "column": 8,
      "text": "Créer un nouveau business plan",
      "context": "template",
      "suggestedKey": "business-plan.actions.create",
      "domain": "business-plan",
      "priority": "high"
    }
  ]
}
```

### Configuration

```typescript
// frontend/src/lib/i18n/tools/audit.config.ts
export const AUDIT_CONFIG = {
  // Répertoires à scanner
  scanPaths: [
    'src/routes',
    'src/lib/components',
    'src/lib/services'
  ],
  
  // Extensions de fichiers
  fileExtensions: ['.svelte', '.ts', '.js'],
  
  // Patterns à ignorer
  ignorePatterns: [
    /console\.(log|error|warn)/,
    /test|spec/i,
    /__tests__/
  ],
  
  // Seuils de détection
  minTextLength: 3,
  maxTextLength: 200,
  
  // Domaines métier
  domainMapping: {
    'business-plan': /business.?plan/i,
    'swot': /swot|force|faiblesse|opportunité|menace/i,
    'cvp': /cvp|value.?proposition/i
  }
};
```

## Outil de Validation (`validate.ts`)

### Description

L'outil de validation vérifie la cohérence, la complétude et la qualité des fichiers de traduction existants.

### Fonctionnalités

#### Validation de Cohérence
- **Clés manquantes** entre les langues
- **Structure JSON** et syntaxe
- **Paramètres d'interpolation** cohérents
- **Règles de pluralisation** correctes

#### Validation de Qualité
- **Longueur des traductions** selon les contraintes
- **Caractères spéciaux** et encodage
- **Cohérence terminologique** dans les domaines
- **Métadonnées** complètes

### Utilisation

#### Validation Complète
```bash
npm run i18n:validate
```

#### Validation par Langue
```bash
# Valider uniquement l'anglais
npm run i18n:validate -- --locale=en

# Valider uniquement le français
npm run i18n:validate -- --locale=fr
```

#### Validation par Domaine
```bash
# Valider un domaine spécifique
npm run i18n:validate -- --domain=business-plan

# Valider plusieurs domaines
npm run i18n:validate -- --domain=business-plan,swot,cvp
```

#### Options de Validation
```bash
# Validation stricte (tous les warnings deviennent des erreurs)
npm run i18n:validate -- --strict

# Validation avec auto-correction
npm run i18n:validate -- --fix

# Validation avec rapport détaillé
npm run i18n:validate -- --detailed

# Validation silencieuse (erreurs uniquement)
npm run i18n:validate -- --quiet
```

### Types d'Erreurs Détectées

#### Erreurs Critiques
```typescript
interface CriticalError {
  type: 'missing_key' | 'invalid_json' | 'missing_file';
  severity: 'error';
  message: string;
  file: string;
  key?: string;
}
```

#### Avertissements
```typescript
interface Warning {
  type: 'long_text' | 'missing_metadata' | 'inconsistent_params';
  severity: 'warning';
  message: string;
  suggestion?: string;
}
```

#### Informations
```typescript
interface Info {
  type: 'unused_key' | 'optimization_opportunity';
  severity: 'info';
  message: string;
}
```

### Exemple de Rapport de Validation

```json
{
  "summary": {
    "totalKeys": 234,
    "validKeys": 228,
    "errors": 3,
    "warnings": 8,
    "info": 2
  },
  "locales": {
    "fr": {
      "completeness": 100,
      "errors": 0,
      "warnings": 2
    },
    "en": {
      "completeness": 97.4,
      "errors": 3,
      "warnings": 6
    }
  },
  "issues": [
    {
      "type": "missing_key",
      "severity": "error",
      "locale": "en",
      "key": "business-plan.actions.exportPptx",
      "message": "Key missing in English translations"
    },
    {
      "type": "long_text",
      "severity": "warning",
      "locale": "fr",
      "key": "common.actions.createBusinessPlan",
      "message": "Text exceeds 15 character limit for mobile buttons",
      "current": "Créer un nouveau Business Plan",
      "suggestion": "Nouveau Plan"
    }
  ]
}
```

## Outil de Génération (`generate.ts`)

### Description

L'outil de génération crée automatiquement les clés de traduction manquantes et génère des templates pour les nouveaux domaines.

### Fonctionnalités

#### Génération Automatique
- **Clés manquantes** détectées par l'audit
- **Templates de domaines** pour nouvelles fonctionnalités
- **Structures JSON** cohérentes
- **Métadonnées** par défaut

#### Génération Interactive
- **Assistant de création** de clés
- **Suggestions intelligentes** de nommage
- **Validation en temps réel**
- **Prévisualisation** des changements

### Utilisation

#### Génération Automatique
```bash
# Générer toutes les clés manquantes
npm run i18n:generate

# Générer pour une langue spécifique
npm run i18n:generate -- --locale=en

# Générer pour un domaine spécifique
npm run i18n:generate -- --domain=business-plan
```

#### Mode Interactif
```bash
# Assistant interactif
npm run i18n:generate -- --interactive

# Mode guidé pour nouveau domaine
npm run i18n:generate -- --new-domain=customer-journey
```

#### Options de Génération
```bash
# Génération avec sauvegarde automatique
npm run i18n:generate -- --auto-save

# Génération avec prévisualisation uniquement
npm run i18n:generate -- --dry-run

# Génération avec templates personnalisés
npm run i18n:generate -- --template=custom-domain.json
```

### Templates de Génération

#### Template de Domaine Standard
```json
{
  "meta": {
    "version": "1.0.0",
    "lastUpdated": "{{timestamp}}",
    "completeness": 0,
    "domain": "{{domainName}}"
  },
  "title": "{{domainTitle}}",
  "actions": {
    "create": "Créer",
    "edit": "Modifier",
    "delete": "Supprimer",
    "save": "Sauvegarder",
    "cancel": "Annuler"
  },
  "states": {
    "loading": "Chargement...",
    "error": "Erreur",
    "success": "Succès",
    "empty": "Aucun élément"
  },
  "forms": {
    "labels": {},
    "placeholders": {},
    "validation": {
      "required": "Ce champ est requis"
    }
  }
}
```

## Script de Compression (`compress-translations.ts`)

### Description

Le script de compression optimise les fichiers de traduction pour réduire la taille des bundles et améliorer les performances de chargement.

### Fonctionnalités

#### Compression Intelligente
- **Minification JSON** sans perte de lisibilité
- **Suppression des métadonnées** en production
- **Compression gzip** des fichiers
- **Optimisation des structures** répétitives

#### Analyse de Performance
- **Mesure des gains** de compression
- **Statistiques détaillées** par domaine
- **Comparaison avant/après**
- **Recommandations d'optimisation**

### Utilisation

```bash
# Compression standard
npm run i18n:compress

# Compression avec analyse détaillée
npm run i18n:compress -- --analyze

# Compression pour production
npm run i18n:compress -- --production

# Compression avec sauvegarde
npm run i18n:compress -- --backup
```

### Exemple de Rapport de Compression

```json
{
  "summary": {
    "originalSize": "145.2 KB",
    "compressedSize": "87.8 KB",
    "compressionRatio": "39.5%",
    "filesProcessed": 14
  },
  "domains": {
    "business-plan": {
      "originalSize": "23.4 KB",
      "compressedSize": "14.1 KB",
      "savings": "9.3 KB"
    }
  },
  "recommendations": [
    "Consider splitting large domains into sub-domains",
    "Remove unused keys in customer-references domain"
  ]
}
```

## Script d'Audit d'Accessibilité (`i18n-accessibility-audit.ts`)

### Description

Ce script vérifie que toutes les traductions respectent les standards d'accessibilité et sont compatibles avec les lecteurs d'écran.

### Fonctionnalités

#### Validation d'Accessibilité
- **aria-labels** traduits
- **Textes alternatifs** pour images
- **Descriptions** pour éléments interactifs
- **Cohérence des rôles** ARIA

#### Tests Automatisés
- **Simulation de lecteur d'écran**
- **Validation des contrastes** textuels
- **Vérification des raccourcis** clavier
- **Tests de navigation** séquentielle

### Utilisation

```bash
# Audit d'accessibilité complet
npm run i18n:accessibility

# Audit par domaine
npm run i18n:accessibility -- --domain=business-plan

# Audit avec tests interactifs
npm run i18n:accessibility -- --interactive

# Génération de rapport WCAG
npm run i18n:accessibility -- --wcag-report
```

## Intégration CI/CD

### Hooks Git

#### Installation
```bash
npm run i18n:install-hooks
```

#### Hooks Disponibles

##### Pre-commit Hook
```bash
#!/bin/bash
# .git/hooks/pre-commit

echo "🔍 Validation des traductions..."

# Validation des fichiers modifiés
npm run i18n:validate --staged

# Audit des nouveaux textes codés en dur
npm run i18n:audit --staged

if [ $? -ne 0 ]; then
  echo "❌ Erreurs de traduction détectées. Commit annulé."
  exit 1
fi

echo "✅ Validation des traductions réussie."
```

##### Pre-push Hook
```bash
#!/bin/bash
# .git/hooks/pre-push

echo "🚀 Validation complète avant push..."

# Validation complète
npm run i18n:check-all

# Tests d'intégration
npm run i18n:test

if [ $? -ne 0 ]; then
  echo "❌ Tests de traduction échoués. Push annulé."
  exit 1
fi

echo "✅ Tous les tests de traduction passent."
```

### Pipeline GitHub Actions

```yaml
# .github/workflows/i18n-validation.yml
name: I18n Validation

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  validate-translations:
    runs-on: ubuntu-latest
    
    steps:
    - name: Checkout code
      uses: actions/checkout@v3
      
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
        
    - name: Install dependencies
      run: npm ci
      
    - name: Validate translations
      run: npm run i18n:validate
      
    - name: Audit hardcoded texts
      run: npm run i18n:audit
      
    - name: Run i18n tests
      run: npm run i18n:test
      
    - name: Check accessibility
      run: npm run i18n:accessibility
      
    - name: Upload reports
      uses: actions/upload-artifact@v3
      if: failure()
      with:
        name: i18n-reports
        path: |
          audit-report.html
          validation-report.json
          accessibility-report.json
```

### Configuration Avancée

#### Variables d'Environnement
```bash
# .env
I18N_DEBUG=true                    # Mode debug
I18N_STRICT_MODE=false            # Mode strict
I18N_AUTO_FIX=true                # Correction automatique
I18N_CACHE_ENABLED=true           # Cache activé
I18N_COMPRESSION_LEVEL=6          # Niveau de compression
```

#### Configuration Personnalisée
```typescript
// frontend/src/lib/i18n/tools/config.ts
export const TOOLS_CONFIG = {
  audit: {
    scanPaths: ['src/routes', 'src/lib'],
    ignorePatterns: [/test/, /spec/],
    outputFormats: ['json', 'html', 'csv'],
    minTextLength: 3
  },
  
  validation: {
    strictMode: false,
    autoFix: true,
    maxTextLength: {
      button: 15,
      tooltip: 50,
      notification: 80
    }
  },
  
  generation: {
    templates: {
      domain: 'templates/domain.json',
      component: 'templates/component.json'
    },
    autoSave: false,
    interactive: true
  }
};
```

## Tests des Outils

### Tests Unitaires

```typescript
// frontend/src/lib/i18n/tests/audit.test.ts
import { TranslationAuditor } from '../tools/audit';

describe('TranslationAuditor', () => {
  it('should detect hardcoded French text', async () => {
    const mockFile = `
      <h1>Créer un business plan</h1>
      <button>Sauvegarder</button>
    `;
    
    const results = await TranslationAuditor.auditContent(mockFile, 'test.svelte');
    
    expect(results).toHaveLength(2);
    expect(results[0].text).toBe('Créer un business plan');
    expect(results[1].text).toBe('Sauvegarder');
  });
});
```

### Tests d'Intégration

```typescript
// frontend/src/lib/i18n/tests/integration.test.ts
describe('I18n Tools Integration', () => {
  it('should complete full workflow', async () => {
    // 1. Audit détecte les textes
    const auditReport = await TranslationAuditor.auditProject();
    expect(auditReport.totalTexts).toBeGreaterThan(0);
    
    // 2. Génération crée les clés
    await TranslationGenerator.generateFromAudit(auditReport);
    
    // 3. Validation confirme la cohérence
    const validationReport = await TranslationValidator.validateAll();
    expect(validationReport.errors).toHaveLength(0);
  });
});
```

## Monitoring et Métriques

### Métriques Collectées

#### Métriques d'Audit
- **Nombre de textes codés en dur** détectés
- **Répartition par domaine** et type
- **Évolution dans le temps**
- **Taux de correction**

#### Métriques de Validation
- **Taux de complétude** par langue
- **Nombre d'erreurs** par type
- **Temps de validation**
- **Fréquence des validations**

#### Métriques de Performance
- **Taille des fichiers** de traduction
- **Temps de chargement** des domaines
- **Efficacité du cache**
- **Taux de compression**

### Dashboard de Monitoring

```typescript
// Exemple de métriques exposées
export interface I18nMetrics {
  audit: {
    totalTexts: number;
    textsByDomain: Record<string, number>;
    lastAuditDate: string;
    correctionRate: number;
  };
  
  validation: {
    completeness: Record<string, number>;
    errorCount: number;
    lastValidationDate: string;
    validationTime: number;
  };
  
  performance: {
    bundleSize: number;
    compressionRatio: number;
    cacheHitRate: number;
    loadTime: number;
  };
}
```

## Dépannage et Support

### Problèmes Courants

#### Erreur de Validation JSON
```bash
# Symptôme
Error: Invalid JSON in fr/business-plan.json at line 23

# Solution
npm run i18n:validate -- --fix
```

#### Clés Manquantes Détectées
```bash
# Symptôme
Warning: Key 'business-plan.actions.export' missing in English

# Solution
npm run i18n:generate -- --locale=en --key=business-plan.actions.export
```

#### Performance de Chargement
```bash
# Symptôme
Slow loading of translation domains

# Solution
npm run i18n:compress -- --production
```

### Logs de Debug

```typescript
// Activation du mode debug
localStorage.setItem('i18n-tools-debug', 'true');

// Logs détaillés dans la console
console.log('[I18N-AUDIT] Scanning file:', filePath);
console.log('[I18N-VALIDATE] Checking key:', key);
console.log('[I18N-GENERATE] Creating template for:', domain);
```

### Support et Contact

#### Documentation
- **Guide développeur** : `frontend/docs/i18n-developer-guide.md`
- **Guide traducteur** : `frontend/docs/i18n-translator-guide.md`
- **Tests de référence** : `frontend/src/lib/i18n/tests/`

#### Équipe Support
- **Issues GitHub** : Pour bugs et demandes de fonctionnalités
- **Code Review** : Validation des modifications i18n
- **Formation** : Sessions de formation sur les outils

---

**Dernière mise à jour** : 2024-01-15
**Version** : 1.0.0
**Maintenance** : Équipe i18n