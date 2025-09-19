# Système d'Internationalisation (i18n) - Guide Complet

Ce guide complet couvre l'utilisation du système d'internationalisation (i18n) de l'application Partner Alliance Suite on AWS, incluant tous les scripts NPM, outils et workflows de migration.

## 📋 Table des Matières

1. [Vue d'ensemble](#vue-densemble)
2. [Installation et Configuration](#installation-et-configuration)
3. [Scripts NPM Disponibles](#scripts-npm-disponibles)
4. [Workflows de Migration](#workflows-de-migration)
5. [Outils de Développement](#outils-de-développement)
6. [Tests et Validation](#tests-et-validation)
7. [Performance et Optimisation](#performance-et-optimisation)
8. [Maintenance et Monitoring](#maintenance-et-monitoring)
9. [Dépannage](#dépannage)
10. [Exemples Pratiques](#exemples-pratiques)

## 🌐 Vue d'ensemble

Le système i18n de l'application utilise **svelte-i18n** et supporte actuellement le français (langue par défaut) et l'anglais. Il est conçu pour être performant, maintenable et extensible.

### Fonctionnalités Principales

- ✅ **Support multi-langue** : Français et anglais avec possibilité d'ajouter d'autres langues
- ✅ **Lazy loading** : Chargement à la demande des traductions
- ✅ **Cache intelligent** : Mise en cache des traductions fréquemment utilisées
- ✅ **Fallback robuste** : Retour automatique vers le français en cas de traduction manquante
- ✅ **Outils d'audit** : Détection automatique des textes hardcodés
- ✅ **Migration assistée** : Outils pour migrer depuis temp-i18n
- ✅ **Validation continue** : Tests automatiques de cohérence
- ✅ **Performance monitoring** : Surveillance des performances en temps réel

### Architecture

```
frontend/src/lib/i18n/
├── index.ts                    # Point d'entrée principal
├── config.ts                   # Configuration du système
├── locales/                    # Fichiers de traductions
│   ├── fr.json                 # Traductions françaises (référence)
│   └── en.json                 # Traductions anglaises
├── services/                   # Services métier
├── tools/                      # Outils de développement
├── scripts/                    # Scripts d'automatisation
└── tests/                      # Tests unitaires et d'intégration
```

## 🚀 Installation et Configuration

### Prérequis

- Node.js 18+
- TypeScript 5+
- SvelteKit 2+
- svelte-i18n 4+

### Configuration de Base

Le système est pré-configuré et prêt à l'emploi. La configuration se trouve dans `src/lib/i18n/config.ts` :

```typescript
export const I18N_CONFIG = {
  defaultLocale: 'fr',
  supportedLocales: ['fr', 'en'],
  fallbackLocale: 'fr',
  loadPath: '/locales/{{lng}}.json',
  cache: {
    enabled: true,
    maxSize: 1000,
    ttl: 3600000 // 1 heure
  }
};
```

### Utilisation dans les Composants

```svelte
<script>
  import { _ } from 'svelte-i18n';
  // ou
  import { t } from '$lib/i18n';
</script>

<!-- Traduction simple -->
<h1>{$_('common.welcome')}</h1>

<!-- Traduction avec paramètres -->
<p>{$_('user.greeting', { values: { name: 'John' } })}</p>

<!-- Traduction avec fallback -->
<span>{$_('optional.text', { default: 'Texte par défaut' })}</span>
```

## 📦 Scripts NPM Disponibles

### Scripts d'Audit et Migration

#### `npm run i18n:audit-migration`
**Description :** Audit complet du projet pour identifier les fichiers utilisant temp-i18n et les textes hardcodés.

**Usage :**
```bash
# Audit standard
npm run i18n:audit-migration

# Audit avec nettoyage automatique
npm run i18n:audit-migration -- --clean

# Audit avec rapport détaillé
npm run i18n:audit-migration -- --output=reports/audit-$(date +%Y%m%d).json --verbose
```

**Fonctionnalités :**
- ✅ Scan de tous les fichiers du projet
- ✅ Identification des usages de temp-i18n
- ✅ Détection des textes hardcodés
- ✅ Classification des fichiers obsolètes
- ✅ Génération de rapports JSON et Markdown
- ✅ Nettoyage sécurisé avec sauvegarde

#### `npm run i18n:validate`
**Description :** Validation complète des traductions et de leur cohérence.

**Usage :**
```bash
# Validation standard
npm run i18n:validate

# Validation d'une langue spécifique
npm run i18n:validate -- --locale=en

# Validation avec rapport HTML
npm run i18n:validate -- --format=html --output=validation-report.html
```

**Vérifications :**
- ✅ Structure JSON valide
- ✅ Cohérence entre langues
- ✅ Clés manquantes ou orphelines
- ✅ Paramètres d'interpolation
- ✅ Métadonnées de traduction

#### `npm run i18n:add-locale`
**Description :** Ajouter une nouvelle langue au système.

**Usage :**
```bash
# Ajouter l'espagnol
npm run i18n:add-locale es "Español"

# Ajouter l'allemand en copiant depuis l'anglais
npm run i18n:add-locale de "Deutsch" --copy-from=en

# Ajouter le portugais brésilien avec nom natif
npm run i18n:add-locale pt-BR "Português (Brasil)" --native-name="Português"
```

**Fonctionnalités :**
- ✅ Validation du code de langue (ISO 639-1)
- ✅ Création du fichier de traductions
- ✅ Mise à jour de la configuration
- ✅ Copie depuis une langue existante
- ✅ Configuration automatique (RTL, formats)

#### `npm run i18n:extract`
**Description :** Extraire les clés de traduction utilisées dans le code.

**Usage :**
```bash
# Extraction standard
npm run i18n:extract

# Extraction avec validation
npm run i18n:extract -- --validate-only

# Extraction avec rapport détaillé
npm run i18n:extract -- --output=extraction-report.html --format=html
```

**Fonctionnalités :**
- ✅ Détection des appels `$_()`, `$t()`, `t()`
- ✅ Identification des clés manquantes
- ✅ Détection des clés orphelines
- ✅ Analyse des paramètres
- ✅ Calcul de couverture

#### `npm run i18n:compress`
**Description :** Optimiser les fichiers de traduction pour la production.

**Usage :**
```bash
# Compression standard
npm run i18n:compress

# Compression production (supprime métadonnées)
npm run i18n:compress:prod

# Compression avec options personnalisées
npm run i18n:compress -- --remove-metadata --compress-keys --minify
```

**Optimisations :**
- ✅ Suppression des métadonnées de développement
- ✅ Compression des clés longues
- ✅ Minification JSON
- ✅ Réduction de la taille des bundles

### Scripts de Migration

#### `npm run i18n:sync-keys`
**Description :** Synchroniser les clés entre temp-i18n et le système i18n.

**Usage :**
```bash
# Synchronisation avec aperçu
npm run i18n:sync-keys:dry-run

# Synchronisation réelle
npm run i18n:sync-keys

# Rapport de synchronisation
npm run i18n:sync-keys:report
```

#### `npm run i18n:migrate-batch`
**Description :** Migration assistée par lots des composants.

**Usage :**
```bash
# Migration du lot UI de base
npm run i18n:migrate-batch -- --batch=ui-components

# Migration avec validation
npm run i18n:migrate-batch -- --batch=cvp-components --validate

# Migration avec rollback automatique
npm run i18n:migrate-batch -- --batch=swot-components --auto-rollback
```

#### `npm run i18n:rollback`
**Description :** Annuler une migration en cas de problème.

**Usage :**
```bash
# Rollback de la dernière migration
npm run i18n:rollback

# Rollback vers un checkpoint spécifique
npm run i18n:rollback -- --checkpoint=20241201-143022

# Rollback avec validation
npm run i18n:rollback -- --validate --dry-run
```

### Scripts de Test et Validation

#### `npm run test:i18n-migration`
**Description :** Tests spécifiques à la migration i18n.

**Usage :**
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

#### `npm run test:non-regression`
**Description :** Tests de non-régression complets.

**Usage :**
```bash
# Tests locaux
npm run test:non-regression

# Tests pour CI/CD
npm run test:non-regression:ci
```

#### `npm run i18n:validate-migration`
**Description :** Validation post-migration.

**Usage :**
```bash
# Validation standard
npm run i18n:validate-migration

# Validation avec rapport détaillé
npm run i18n:validate-migration -- --detailed --output=migration-validation.html
```

### Scripts de Performance

#### `npm run i18n:performance`
**Description :** Benchmarks de performance du système i18n.

**Usage :**
```bash
# Benchmark standard
npm run i18n:performance

# Benchmark pour CI/CD
npm run i18n:performance:ci

# Monitoring en temps réel
npm run i18n:performance:monitor

# Analyse des tendances
npm run i18n:performance:trend
```

#### `npm run i18n:optimize`
**Description :** Optimisations automatiques des performances.

**Usage :**
```bash
# Optimisation standard
npm run i18n:optimize

# Optimisation avec rapport
npm run i18n:optimize -- --report --verbose
```

### Scripts de Tests E2E

#### `npm run test:e2e:i18n`
**Description :** Tests end-to-end du système i18n.

**Usage :**
```bash
# Tests E2E standard
npm run test:e2e:i18n

# Tests E2E de performance
npm run test:e2e:i18n:performance

# Tests E2E d'accessibilité
npm run test:e2e:i18n:accessibility

# Suite complète
npm run test:i18n:complete
```

### Scripts d'Accessibilité

#### `npm run i18n:accessibility:audit`
**Description :** Audit d'accessibilité des traductions.

**Usage :**
```bash
# Audit standard
npm run i18n:accessibility:audit

# Audit avec rapport détaillé
npm run i18n:accessibility:audit -- --detailed --output=accessibility-report.html
```

## 🔄 Workflows de Migration

### Workflow Complet de Migration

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

## 🛠️ Outils de Développement

### CLI Principal

```bash
# Accès au CLI principal
npm run i18n

# Workflow automatisé
npm run i18n:workflow

# Aide contextuelle
npm run i18n -- --help
```

### Outils Spécialisés

#### Translation Manager
```bash
# Gestionnaire de traductions
npm run translation

# Statut des traductions
npm run translation:status

# Workflow complet
npm run translation:workflow
```

#### Outils d'Audit
```bash
# Audit complet
npm run i18n:audit

# Audit avec options
npm run i18n:audit -- --format=html --verbose
```

## 🧪 Tests et Validation

### Types de Tests

#### Tests Unitaires
- Services i18n
- Utilitaires de traduction
- Cache et lazy loading
- Validation des clés

#### Tests d'Intégration
- Chargement des traductions
- Changement de langue
- Fallback automatique
- Performance du cache

#### Tests E2E
- Parcours utilisateur multilingue
- Changement de langue en temps réel
- Persistance des préférences
- Accessibilité

#### Tests de Performance
- Temps de chargement des traductions
- Utilisation mémoire
- Taille des bundles
- Latence de changement de langue

### Commandes de Test

```bash
# Tests unitaires i18n
npm run i18n:test
npm run i18n:test:watch

# Tests d'intégration
npm run test:i18n-migration

# Tests E2E
npm run test:e2e:i18n

# Tests de performance
npm run test:performance

# Suite complète
npm run test:i18n:complete
```

## ⚡ Performance et Optimisation

### Métriques de Performance

Le système surveille automatiquement :
- **Temps de chargement** : < 100ms pour les traductions en cache
- **Temps de changement de langue** : < 200ms
- **Utilisation mémoire** : < 5MB pour toutes les traductions
- **Taille des bundles** : Augmentation < 10% par rapport au baseline

### Optimisations Automatiques

```bash
# Optimisation du cache
npm run i18n:optimize

# Compression des traductions
npm run i18n:compress:prod

# Monitoring des performances
npm run i18n:performance:monitor
```

### Configuration de Performance

```typescript
// Configuration optimisée pour la production
export const PERFORMANCE_CONFIG = {
  cache: {
    enabled: true,
    maxSize: 1000,
    ttl: 3600000,
    preload: ['common', 'navigation']
  },
  lazyLoading: {
    enabled: true,
    chunkSize: 50,
    preloadThreshold: 0.8
  },
  compression: {
    enabled: true,
    level: 9,
    removeMetadata: true
  }
};
```

## 🔧 Maintenance et Monitoring

### Monitoring Automatique

Le système inclut un monitoring automatique qui surveille :
- Taux de succès des traductions
- Performance du cache
- Erreurs de chargement
- Utilisation des langues

### Scripts de Maintenance

```bash
# Nettoyage des caches
npm run i18n:cache:clear

# Validation périodique
npm run i18n:validate -- --schedule=daily

# Mise à jour des métadonnées
npm run i18n:metadata:update

# Archivage des rapports
npm run i18n:reports:archive
```

### Alertes et Notifications

Le système peut être configuré pour envoyer des alertes en cas de :
- Traductions manquantes détectées
- Dégradation des performances
- Erreurs de validation
- Échecs de migration

## 🚨 Dépannage

### Problèmes Courants

#### Traductions Non Affichées
```bash
# Vérifier la configuration
npm run i18n:validate

# Vérifier le cache
npm run i18n:cache:status

# Recharger les traductions
npm run i18n:reload
```

#### Erreurs de Migration
```bash
# Vérifier l'état de la migration
npm run i18n:migration:status

# Rollback si nécessaire
npm run i18n:rollback

# Validation post-rollback
npm run i18n:validate-migration
```

#### Problèmes de Performance
```bash
# Analyser les performances
npm run i18n:performance:analyze

# Optimiser automatiquement
npm run i18n:optimize

# Vérifier les métriques
npm run i18n:performance:monitor
```

### Logs et Diagnostics

```bash
# Logs détaillés
npm run i18n:logs -- --level=debug

# Diagnostic complet
npm run i18n:diagnostic

# Export des métriques
npm run i18n:metrics:export
```

## 💡 Exemples Pratiques

### Exemple 1 : Ajouter une Nouvelle Langue

```bash
# 1. Ajouter l'espagnol
npm run i18n:add-locale es "Español" --copy-from=en

# 2. Valider l'installation
npm run i18n:validate -- --locale=es

# 3. Tester dans l'interface
npm run dev
```

### Exemple 2 : Migration d'un Composant

```bash
# 1. Identifier les textes hardcodés
npm run i18n:audit -- --file=src/lib/components/MyComponent.svelte

# 2. Générer les clés manquantes
npm run i18n:generate -- --file=src/lib/components/MyComponent.svelte

# 3. Migrer le composant
# Remplacer manuellement les textes par des appels $_()

# 4. Valider la migration
npm run i18n:validate
npm run test:i18n-migration
```

### Exemple 3 : Optimisation pour la Production

```bash
# 1. Audit de performance
npm run i18n:performance

# 2. Compression des traductions
npm run i18n:compress:prod

# 3. Optimisation automatique
npm run i18n:optimize

# 4. Validation finale
npm run test:performance
npm run test:non-regression:ci
```

### Exemple 4 : Workflow CI/CD

```yaml
# .github/workflows/i18n.yml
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

## 📚 Ressources Additionnelles

### Documentation Technique
- [svelte-i18n Documentation](https://github.com/kaisermann/svelte-i18n)
- [Spécification i18n Migration](/.kiro/specs/i18n-migration-temp-to-real/)
- [Guide des Outils](./tools/README.md)

### Bonnes Pratiques
- Utilisez des clés descriptives et hiérarchiques
- Groupez les traductions par domaine métier
- Documentez le contexte d'utilisation
- Testez dans toutes les langues supportées
- Surveillez les performances régulièrement

### Support et Contribution
- Rapportez les bugs via les issues GitHub
- Proposez des améliorations via les pull requests
- Consultez les logs pour le dépannage
- Utilisez les outils de diagnostic intégrés

---

**Version :** 1.0.0  
**Dernière mise à jour :** 2024-12-19  
**Auteur :** Équipe de développement Partner Alliance Suite on AWS

Ce guide est maintenu automatiquement et mis à jour avec chaque release du système i18n.