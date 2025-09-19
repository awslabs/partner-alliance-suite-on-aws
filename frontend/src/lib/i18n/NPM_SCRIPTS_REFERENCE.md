# Référence Complète des Scripts NPM i18n

Ce document liste tous les scripts NPM disponibles pour le système d'internationalisation, avec leurs descriptions détaillées, options et cas d'usage.

## 📋 Index des Scripts

### Scripts d'Audit et Migration
- [`i18n:audit-migration`](#i18naudit-migration) - Audit complet du projet
- [`i18n:validate`](#i18nvalidate) - Validation des traductions
- [`i18n:add-locale`](#i18nadd-locale) - Ajouter une nouvelle langue
- [`i18n:extract`](#i18nextract) - Extraire les clés utilisées
- [`i18n:compress`](#i18ncompress) - Optimiser les traductions

### Scripts de Synchronisation
- [`i18n:sync-keys`](#i18nsync-keys) - Synchroniser les clés
- [`i18n:migrate-batch`](#i18nmigrate-batch) - Migration par lots
- [`i18n:rollback`](#i18nrollback) - Annuler une migration
- [`i18n:validate-migration`](#i18nvalidate-migration) - Valider la migration

### Scripts de Test
- [`test:i18n-migration`](#testi18n-migration) - Tests de migration
- [`test:non-regression`](#testnon-regression) - Tests de non-régression
- [`test:e2e:i18n`](#teste2ei18n) - Tests end-to-end
- [`test:performance`](#testperformance) - Tests de performance

### Scripts de Performance
- [`i18n:performance`](#i18nperformance) - Benchmarks de performance
- [`i18n:optimize`](#i18noptimize) - Optimisations automatiques
- [`i18n:performance:monitor`](#i18nperformancemonitor) - Monitoring temps réel

### Scripts CLI et Outils
- [`i18n`](#i18n) - CLI principal
- [`i18n:workflow`](#i18nworkflow) - Workflow automatisé
- [`translation`](#translation) - Gestionnaire de traductions

---

## Scripts d'Audit et Migration

### `i18n:audit-migration`

**Description :** Effectue un audit complet du projet pour identifier les fichiers utilisant temp-i18n, les textes hardcodés et les fichiers obsolètes.

**Commande :** `npm run i18n:audit-migration`

**Script sous-jacent :** `npx tsx scripts/i18n-audit-migration.ts`

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--clean` | Effectue le nettoyage automatique des fichiers obsolètes | `--clean` |
| `--output` | Fichier de sortie pour le rapport | `--output=audit-report.json` |
| `--format` | Format du rapport (json, markdown, html) | `--format=html` |
| `--verbose` | Affichage détaillé | `--verbose` |
| `--dry-run` | Simulation sans modifications | `--dry-run` |

#### Exemples d'Usage

```bash
# Audit standard
npm run i18n:audit-migration

# Audit avec nettoyage automatique
npm run i18n:audit-migration -- --clean

# Audit avec rapport HTML détaillé
npm run i18n:audit-migration -- --output=reports/audit-$(date +%Y%m%d).html --format=html --verbose

# Simulation de nettoyage
npm run i18n:audit-migration -- --clean --dry-run
```

#### Fonctionnalités

- ✅ Scan de tous les fichiers du projet
- ✅ Identification des usages de temp-i18n
- ✅ Détection des textes hardcodés français
- ✅ Classification des fichiers obsolètes
- ✅ Génération de rapports JSON, Markdown et HTML
- ✅ Nettoyage sécurisé avec sauvegarde automatique
- ✅ Validation de la compilation après nettoyage

#### Sortie Attendue

```json
{
  "timestamp": "2024-12-19T10:30:00.000Z",
  "totalFilesScanned": 207,
  "summary": {
    "filesToMigrate": 207,
    "filesToClean": 45,
    "keysToMigrate": 156,
    "compilationValid": true
  },
  "classifications": {
    "tempI18nUsage": [...],
    "obsoleteDocs": [...],
    "obsoleteScripts": [...]
  }
}
```

---

### `i18n:validate`

**Description :** Valide la cohérence et la complétude des fichiers de traduction.

**Commande :** `npm run i18n:validate`

**Script sous-jacent :** `npx ts-node src/lib/i18n/tools/cli/validate.ts`

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--locale` | Valider une langue spécifique | `--locale=en` |
| `--output` | Fichier de sortie pour le rapport | `--output=validation.html` |
| `--format` | Format du rapport (json, html, csv) | `--format=html` |
| `--verbose` | Affichage détaillé | `--verbose` |
| `--fail-on-missing` | Échouer si des clés sont manquantes | `--fail-on-missing` |

#### Exemples d'Usage

```bash
# Validation standard
npm run i18n:validate

# Validation d'une langue spécifique
npm run i18n:validate -- --locale=en --verbose

# Validation avec rapport HTML
npm run i18n:validate -- --format=html --output=validation-report.html

# Validation stricte pour CI/CD
npm run i18n:validate -- --fail-on-missing
```

#### Vérifications Effectuées

- ✅ Structure JSON valide
- ✅ Cohérence entre langues (clés manquantes/orphelines)
- ✅ Validation des paramètres d'interpolation
- ✅ Vérification des métadonnées
- ✅ Calcul du pourcentage de complétude
- ✅ Détection des clés dupliquées

---

### `i18n:add-locale`

**Description :** Ajoute une nouvelle langue au système i18n avec configuration automatique.

**Commande :** `npm run i18n:add-locale <code> <name> [options]`

**Script sous-jacent :** `npx tsx scripts/i18n-add-locale.ts`

#### Paramètres Requis

| Paramètre | Description | Exemple |
|-----------|-------------|---------|
| `code` | Code de langue ISO 639-1 | `es`, `de`, `pt-BR` |
| `name` | Nom de la langue | `"Español"`, `"Deutsch"` |

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--copy-from` | Copier depuis une langue existante | `--copy-from=en` |
| `--native-name` | Nom natif de la langue | `--native-name="Português"` |

#### Exemples d'Usage

```bash
# Ajouter l'espagnol
npm run i18n:add-locale es "Español"

# Ajouter l'allemand en copiant depuis l'anglais
npm run i18n:add-locale de "Deutsch" --copy-from=en

# Ajouter le portugais brésilien avec nom natif
npm run i18n:add-locale pt-BR "Português (Brasil)" --native-name="Português"
```

#### Fonctionnalités

- ✅ Validation du code de langue (ISO 639-1)
- ✅ Création du fichier de traductions
- ✅ Mise à jour automatique de la configuration
- ✅ Copie depuis une langue existante
- ✅ Configuration automatique (RTL, formats de date/nombre)
- ✅ Validation de l'installation

---

### `i18n:extract`

**Description :** Extrait toutes les clés de traduction utilisées dans le code source.

**Commande :** `npm run i18n:extract`

**Script sous-jacent :** `npx ts-node src/lib/i18n/tools/cli/extract.ts`

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--validate-only` | Mode validation uniquement | `--validate-only` |
| `--include-existing` | Inclure les clés orphelines | `--include-existing` |
| `--output` | Fichier de sortie | `--output=extraction.html` |
| `--format` | Format du rapport | `--format=html` |
| `--exclude-dirs` | Répertoires à exclure | `--exclude-dirs=node_modules,dist` |

#### Exemples d'Usage

```bash
# Extraction standard
npm run i18n:extract

# Extraction avec validation uniquement
npm run i18n:extract -- --validate-only

# Extraction avec rapport détaillé
npm run i18n:extract -- --include-existing --output=extraction-report.html --format=html
```

#### Fonctionnalités

- ✅ Détection des appels `$_()`, `$t()`, `t()`
- ✅ Identification des clés manquantes
- ✅ Détection des clés orphelines
- ✅ Analyse des paramètres d'interpolation
- ✅ Calcul de la couverture des traductions
- ✅ Support des patterns complexes

---

### `i18n:compress`

**Description :** Optimise les fichiers de traduction pour la production.

**Commandes :**
- `npm run i18n:compress` - Compression standard
- `npm run i18n:compress:prod` - Compression production

**Script sous-jacent :** `npx ts-node src/lib/i18n/scripts/compress-translations.ts`

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--remove-metadata` | Supprimer les métadonnées | `--remove-metadata` |
| `--compress-keys` | Compresser les clés longues | `--compress-keys` |
| `--minify` | Minification JSON | `--minify` |
| `--output` | Répertoire de sortie | `--output=dist/locales` |

#### Exemples d'Usage

```bash
# Compression standard
npm run i18n:compress

# Compression production complète
npm run i18n:compress:prod

# Compression personnalisée
npm run i18n:compress -- --remove-metadata --compress-keys --minify
```

#### Optimisations

- ✅ Suppression des métadonnées de développement
- ✅ Compression des clés longues
- ✅ Minification JSON
- ✅ Réduction de la taille des bundles (jusqu'à 40%)
- ✅ Préservation de la fonctionnalité

---

## Scripts de Synchronisation

### `i18n:sync-keys`

**Description :** Synchronise les clés entre temp-i18n et le système i18n.

**Commandes :**
- `npm run i18n:sync-keys` - Synchronisation réelle
- `npm run i18n:sync-keys:dry-run` - Simulation
- `npm run i18n:sync-keys:report` - Rapport uniquement

**Script sous-jacent :** `npx tsx src/lib/i18n/scripts/sync-keys.ts`

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--dry-run` | Mode simulation | `--dry-run` |
| `--report-only` | Génération de rapport uniquement | `--report-only` |
| `--verbose` | Affichage détaillé | `--verbose` |
| `--backup` | Créer une sauvegarde | `--backup` |

#### Exemples d'Usage

```bash
# Aperçu des changements
npm run i18n:sync-keys:dry-run

# Synchronisation réelle
npm run i18n:sync-keys

# Rapport détaillé
npm run i18n:sync-keys:report
```

---

### `i18n:migrate-batch`

**Description :** Migration assistée par lots des composants utilisant temp-i18n.

**Commande :** `npm run i18n:migrate-batch`

**Script sous-jacent :** `npx tsx scripts/i18n-migration-assistant.ts`

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--batch` | Lot à migrer | `--batch=ui-components` |
| `--validate` | Validation post-migration | `--validate` |
| `--auto-rollback` | Rollback automatique en cas d'erreur | `--auto-rollback` |
| `--dry-run` | Simulation | `--dry-run` |

#### Lots Disponibles

- `ui-components` - Composants UI de base (20 fichiers)
- `cvp-components` - Composants CVP (50 fichiers)
- `swot-components` - Composants SWOT (40 fichiers)
- `business-plan-components` - Composants Business Plan (60 fichiers)
- `remaining-components` - Composants restants (37 fichiers)

#### Exemples d'Usage

```bash
# Migration du lot UI de base
npm run i18n:migrate-batch -- --batch=ui-components

# Migration avec validation
npm run i18n:migrate-batch -- --batch=cvp-components --validate

# Simulation de migration
npm run i18n:migrate-batch -- --batch=swot-components --dry-run
```

---

### `i18n:rollback`

**Description :** Annule une migration en cas de problème.

**Commande :** `npm run i18n:rollback`

**Script sous-jacent :** `npx tsx scripts/i18n-rollback.ts`

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--checkpoint` | Checkpoint spécifique | `--checkpoint=20241201-143022` |
| `--validate` | Validation post-rollback | `--validate` |
| `--dry-run` | Simulation | `--dry-run` |

#### Exemples d'Usage

```bash
# Rollback de la dernière migration
npm run i18n:rollback

# Rollback vers un checkpoint spécifique
npm run i18n:rollback -- --checkpoint=20241201-143022

# Simulation de rollback
npm run i18n:rollback -- --validate --dry-run
```

---

### `i18n:validate-migration`

**Description :** Valide l'état de la migration et détecte les problèmes.

**Commande :** `npm run i18n:validate-migration`

**Script sous-jacent :** `npx tsx scripts/i18n-post-migration-validator.ts`

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--detailed` | Rapport détaillé | `--detailed` |
| `--output` | Fichier de sortie | `--output=migration-validation.html` |
| `--fix-issues` | Correction automatique | `--fix-issues` |

#### Exemples d'Usage

```bash
# Validation standard
npm run i18n:validate-migration

# Validation avec rapport détaillé
npm run i18n:validate-migration -- --detailed --output=migration-validation.html

# Validation avec correction automatique
npm run i18n:validate-migration -- --fix-issues
```

---

## Scripts de Test

### `test:i18n-migration`

**Description :** Tests spécifiques à la migration i18n.

**Commandes :**
- `npm run test:i18n-migration` - Tests standard
- `npm run test:i18n-migration:watch` - Mode watch
- `npm run test:i18n-migration:coverage` - Avec couverture
- `npm run test:i18n-migration:ci` - Pour CI/CD

**Script sous-jacent :** `vitest run src/test/i18n-migration/`

#### Exemples d'Usage

```bash
# Tests standard
npm run test:i18n-migration

# Tests en mode watch
npm run test:i18n-migration:watch

# Tests avec couverture
npm run test:i18n-migration:coverage

# Tests pour CI/CD
npm run test:i18n-migration:ci
```

---

### `test:non-regression`

**Description :** Tests de non-régression complets après migration.

**Commandes :**
- `npm run test:non-regression` - Tests locaux
- `npm run test:non-regression:ci` - Pour CI/CD

**Script sous-jacent :** Combinaison de tests i18n, vérification TypeScript et build

#### Exemples d'Usage

```bash
# Tests de non-régression locaux
npm run test:non-regression

# Tests pour CI/CD
npm run test:non-regression:ci
```

---

### `test:e2e:i18n`

**Description :** Tests end-to-end du système i18n.

**Commandes :**
- `npm run test:e2e:i18n` - Tests E2E standard
- `npm run test:e2e:i18n:performance` - Tests de performance
- `npm run test:e2e:i18n:accessibility` - Tests d'accessibilité
- `npm run test:i18n:complete` - Suite complète

#### Exemples d'Usage

```bash
# Tests E2E standard
npm run test:e2e:i18n

# Tests E2E de performance
npm run test:e2e:i18n:performance

# Suite complète
npm run test:i18n:complete
```

---

## Scripts de Performance

### `i18n:performance`

**Description :** Benchmarks de performance du système i18n.

**Commandes :**
- `npm run i18n:performance` - Benchmark standard
- `npm run i18n:performance:ci` - Pour CI/CD

**Script sous-jacent :** `npx tsx scripts/i18n-performance-benchmark.ts`

#### Options Disponibles

| Option | Description | Exemple |
|--------|-------------|---------|
| `--ci` | Mode CI/CD | `--ci` |
| `--iterations` | Nombre d'itérations | `--iterations=1000` |
| `--output` | Fichier de sortie | `--output=perf-report.json` |

#### Métriques Mesurées

- ⏱️ Temps de chargement des traductions
- 🧠 Utilisation mémoire
- 📦 Taille des bundles
- 🔄 Temps de changement de langue
- 💾 Performance du cache

---

### `i18n:performance:monitor`

**Description :** Monitoring en temps réel des performances.

**Commandes :**
- `npm run i18n:performance:monitor` - Monitoring standard
- `npm run i18n:performance:monitor:ci` - Pour CI/CD
- `npm run i18n:performance:trend` - Analyse des tendances

**Script sous-jacent :** `npx tsx scripts/i18n-performance-monitor.ts`

#### Exemples d'Usage

```bash
# Monitoring en temps réel
npm run i18n:performance:monitor

# Analyse des tendances
npm run i18n:performance:trend

# Monitoring pour CI/CD
npm run i18n:performance:monitor:ci
```

---

### `i18n:optimize`

**Description :** Optimisations automatiques des performances.

**Commande :** `npm run i18n:optimize`

**Script sous-jacent :** Service d'optimisation des performances

#### Optimisations Appliquées

- 🚀 Optimisation du cache
- 📦 Compression des traductions
- 🔄 Amélioration du lazy loading
- 🧹 Nettoyage des clés inutilisées
- ⚡ Préchargement intelligent

---

## Scripts CLI et Outils

### `i18n`

**Description :** CLI principal pour tous les outils i18n.

**Commande :** `npm run i18n <command> [options]`

**Script sous-jacent :** `npx ts-node src/lib/i18n/tools/cli/index.ts`

#### Commandes Disponibles

| Commande | Description |
|----------|-------------|
| `audit` | Auditer les textes codés en dur |
| `validate` | Valider les traductions |
| `generate` | Générer les clés manquantes |
| `extract` | Extraire les clés utilisées |
| `workflow` | Workflow automatisé complet |

#### Exemples d'Usage

```bash
# Aide générale
npm run i18n -- --help

# Workflow automatisé
npm run i18n:workflow

# Commande spécifique
npm run i18n audit -- --verbose
```

---

### `translation`

**Description :** Gestionnaire de traductions avancé.

**Commandes :**
- `npm run translation` - Interface principale
- `npm run translation:status` - Statut des traductions
- `npm run translation:workflow` - Workflow complet

**Script sous-jacent :** `npx tsx tools/translation/translation-manager.ts`

#### Commandes Disponibles

| Commande | Description |
|----------|-------------|
| `status` | Statut des traductions |
| `extract` | Extraire nouvelles clés |
| `translate` | Traduire automatiquement |
| `replace` | Remplacer textes hardcodés |
| `validate` | Valider traductions |
| `full-workflow` | Workflow complet |
| `quick-fix` | Corrections rapides |

---

## Scripts d'Accessibilité

### `i18n:accessibility:audit`

**Description :** Audit d'accessibilité des traductions.

**Commande :** `npm run i18n:accessibility:audit`

**Script sous-jacent :** `npx tsx scripts/i18n-accessibility-audit.ts`

#### Vérifications

- ♿ Longueur des textes
- 🔤 Contraste des couleurs
- 📱 Responsive design
- ⌨️ Navigation clavier
- 🔊 Lecteurs d'écran

---

## Workflows Recommandés

### Workflow de Migration Complète

```bash
# 1. Audit initial
npm run i18n:audit-migration -- --output=audit-initial.json

# 2. Synchronisation des clés
npm run i18n:sync-keys:dry-run
npm run i18n:sync-keys

# 3. Migration par lots
npm run i18n:migrate-batch -- --batch=ui-components
npm run i18n:migrate-batch -- --batch=cvp-components
npm run i18n:migrate-batch -- --batch=swot-components
npm run i18n:migrate-batch -- --batch=business-plan-components
npm run i18n:migrate-batch -- --batch=remaining-components

# 4. Validation finale
npm run i18n:validate-migration
npm run test:non-regression

# 5. Nettoyage final
npm run i18n:audit-migration -- --clean
```

### Workflow de Développement Quotidien

```bash
# Validation avant commit
npm run i18n:validate
npm run i18n:extract -- --validate-only

# Tests rapides
npm run test:i18n-migration

# Performance check
npm run i18n:performance:monitor
```

### Workflow de Release

```bash
# Validation complète
npm run i18n:validate
npm run test:i18n:complete

# Optimisation production
npm run i18n:compress:prod
npm run i18n:optimize

# Tests finaux
npm run test:non-regression:ci
```

---

## Configuration CI/CD

### GitHub Actions

```yaml
name: i18n Validation
on: [push, pull_request]

jobs:
  i18n:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
        working-directory: frontend
      
      - name: Validate translations
        run: npm run i18n:validate
        working-directory: frontend
      
      - name: Run i18n tests
        run: npm run test:i18n-migration:ci
        working-directory: frontend
      
      - name: Performance check
        run: npm run i18n:performance:ci
        working-directory: frontend
      
      - name: Non-regression tests
        run: npm run test:non-regression:ci
        working-directory: frontend
```

### Pre-commit Hooks

```bash
# .husky/pre-commit
#!/bin/sh
cd frontend
npm run i18n:validate || exit 1
npm run i18n:extract -- --validate-only || exit 1
```

---

**Version :** 1.0.0  
**Dernière mise à jour :** 2024-12-19  
**Auteur :** Équipe de développement Partner Alliance Suite on AWS

Cette référence est maintenue automatiquement et synchronisée avec les scripts disponibles dans package.json.