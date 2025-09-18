# Suite de Tests de Non-Régression i18n

Cette suite de tests valide que la migration du système `temp-i18n` vers le système i18n complet ne cause aucune régression fonctionnelle.

## Vue d'Ensemble

La suite de tests de non-régression couvre tous les aspects critiques de la migration i18n :

- **Services d'audit et nettoyage** - Validation du scan et nettoyage des fichiers obsolètes
- **Synchronisation des clés** - Tests de la synchronisation entre temp-i18n et le système i18n
- **Assistant de migration** - Validation de la migration par lots avec rollback
- **Tests d'intégration** - Validation que la compilation et l'intégration fonctionnent
- **Validation TypeScript** - S'assurer qu'aucune nouvelle erreur TypeScript n'apparaît
- **Génération de rapports** - Tests du système de rapport automatique

## Structure des Tests

```
src/test/i18n-migration/
├── index.test.ts                    # Orchestrateur principal de la suite
├── audit-service.test.ts            # Tests du service d'audit
├── key-sync-service.test.ts         # Tests de synchronisation des clés
├── migration-assistant.test.ts      # Tests de l'assistant de migration
├── integration.test.ts              # Tests d'intégration
├── typescript-validation.test.ts    # Tests de validation TypeScript
├── non-regression-report.test.ts    # Tests de génération de rapports
└── README.md                        # Ce fichier
```

## Exécution des Tests

### Tests Locaux

```bash
# Exécuter tous les tests de migration
npm run test:i18n-migration

# Mode watch pour développement
npm run test:i18n-migration:watch

# Avec couverture de code
npm run test:i18n-migration:coverage

# Suite complète de non-régression (tests + compilation + build)
npm run test:non-regression
```

### Tests CI/CD

```bash
# Tests avec rapport JUnit pour CI
npm run test:i18n-migration:ci

# Suite complète pour CI
npm run test:non-regression:ci
```

### Tests Spécifiques

```bash
# Test d'une catégorie spécifique
npx vitest run src/test/i18n-migration/audit-service.test.ts

# Test avec pattern
npx vitest run --testNamePattern="should validate"

# Test avec configuration spécifique
npx vitest run --config vitest.i18n-migration.config.ts
```

## Configuration

### Configuration Vitest

La configuration spécifique aux tests de migration est dans `vitest.i18n-migration.config.ts` :

- **Timeout** : 30 secondes par test (migration peut être lente)
- **Environnement** : jsdom pour simuler le navigateur
- **Couverture** : Seuils de 70% minimum
- **Rapports** : JUnit XML pour CI, HTML pour développement

### Variables d'Environnement

```bash
# Activer les tests E2E (désactivés par défaut en CI)
ENABLE_E2E_TESTS=true npm run test:i18n-migration

# Mode debug avec logs détaillés
DEBUG=1 npm run test:i18n-migration

# Configuration CI
CI=true npm run test:i18n-migration:ci
```

## Catégories de Tests

### 1. Tests du Service d'Audit (`audit-service.test.ts`)

Valide le service qui scanne et nettoie les fichiers obsolètes :

- **Scan et classification** des fichiers temp-i18n, documentation obsolète, scripts temporaires
- **Extraction des clés** depuis temp-i18n.ts avec comptage d'usage
- **Vérification des clés manquantes** dans le système i18n
- **Sauvegarde sécurisée** avant nettoyage
- **Validation de compilation** après nettoyage

**Tests clés :**
- `should identify temp-i18n usage files correctly`
- `should extract all keys from temp-i18n file`
- `should create backup before cleaning files`
- `should validate compilation after cleanup`

### 2. Tests de Synchronisation des Clés (`key-sync-service.test.ts`)

Valide la synchronisation des clés entre temp-i18n et le système i18n :

- **Extraction des clés** avec métadonnées contextuelles
- **Synchronisation vers fr.json et en.json** avec génération de traductions
- **Validation de structure** JSON et cohérence entre langues
- **Gestion des clés imbriquées** et préservation des traductions existantes

**Tests clés :**
- `should extract all keys from temp-i18n file`
- `should add missing keys to fr.json`
- `should generate English translations for new keys`
- `should validate JSON structure integrity`

### 3. Tests de l'Assistant de Migration (`migration-assistant.test.ts`)

Valide la migration par lots avec validation et rollback :

- **Analyse des dépendances** entre fichiers pour créer des lots logiques
- **Validation pré-migration** (compilation, clés manquantes, espace disque)
- **Création de sauvegardes** par lot avec métadonnées
- **Génération d'instructions** de migration détaillées
- **Validation des fichiers** individuels (syntaxe, imports, conflits)

**Tests clés :**
- `should classify files into appropriate batches`
- `should validate that dependent batches are completed`
- `should create backup directory for batch`
- `should generate step-by-step migration instructions`

### 4. Tests d'Intégration (`integration.test.ts`)

Valide l'intégration complète du workflow de migration :

- **Workflow complet** de migration avec toutes les étapes
- **Validation de compilation** TypeScript et Svelte
- **Validation d'intégrité** du système i18n
- **Tests de performance** et métriques
- **Génération de rapports** de migration

**Tests clés :**
- `should execute full migration workflow successfully`
- `should validate TypeScript compilation`
- `should validate i18n system integrity`
- `should complete migration workflow within reasonable time`

### 5. Tests de Validation TypeScript (`typescript-validation.test.ts`)

S'assure qu'aucune nouvelle erreur TypeScript n'apparaît :

- **Validation TypeScript** après migration avec baseline
- **Validation des types i18n** (imports, usages, clés)
- **Détection d'usages dépréciés** (temp-i18n, $t(), etc.)
- **Gestion de baseline** pour comparer les erreurs

**Tests clés :**
- `should validate TypeScript without new errors`
- `should detect deprecated temp-i18n usage`
- `should create TypeScript baseline`
- `should categorize TypeScript errors correctly`

### 6. Tests de Génération de Rapports (`non-regression-report.test.ts`)

Valide le système de rapport automatique de non-régression :

- **Génération de rapport complet** avec toutes les métriques
- **Détection de régressions** dans tests, compilation, i18n, performance
- **Calcul du score de régression** (0-100)
- **Génération de recommandations** basées sur les résultats
- **Création d'artefacts** (HTML, JSON, JUnit XML)

**Tests clés :**
- `should generate comprehensive non-regression report`
- `should detect test regressions`
- `should calculate perfect regression score for no issues`
- `should generate recommendations for test failures`

## Métriques et Seuils

### Couverture de Code

- **Seuil minimum** : 70% pour branches, fonctions, lignes, statements
- **Cible recommandée** : 85%+ pour les services critiques
- **Exclusions** : Fichiers de test, mocks, configuration

### Performance

- **Timeout par test** : 30 secondes maximum
- **Suite complète** : < 5 minutes
- **Mémoire** : < 100MB d'augmentation pendant les tests
- **Taille bundle** : Augmentation < 10% après migration

### Qualité

- **Score de régression** : 90+ pour succès, 70+ pour warning
- **Erreurs TypeScript** : 0 nouvelle erreur autorisée
- **Tests en échec** : 0 pour succès, < 5% pour warning

## Rapports Générés

### Formats de Sortie

1. **HTML** (`test-results/i18n-migration/test-suite-result.html`)
   - Rapport visuel avec graphiques et détails
   - Navigation par catégorie de tests
   - Recommandations d'amélioration

2. **JSON** (`test-results/i18n-migration/test-suite-result.json`)
   - Données structurées pour analyse programmatique
   - Métriques détaillées par catégorie
   - Historique des baselines

3. **JUnit XML** (`test-results/i18n-migration/junit-results.xml`)
   - Format standard pour intégration CI/CD
   - Compatible avec Jenkins, GitHub Actions, etc.
   - Détails des échecs par test

### Artefacts Additionnels

- **Couverture** : `test-results/i18n-migration/coverage/index.html`
- **Baseline TypeScript** : `test-results/i18n-migration-baseline.json`
- **Logs détaillés** : `test-results/i18n-migration/test-execution.log`

## Intégration CI/CD

### GitHub Actions

```yaml
name: I18n Migration Tests
on: [push, pull_request]

jobs:
  i18n-migration-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test:non-regression:ci
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-results
          path: test-results/
```

### Jenkins

```groovy
pipeline {
    agent any
    stages {
        stage('I18n Migration Tests') {
            steps {
                sh 'npm ci'
                sh 'npm run test:non-regression:ci'
            }
            post {
                always {
                    publishTestResults testResultsPattern: 'test-results/**/*.xml'
                    publishHTML([
                        allowMissing: false,
                        alwaysLinkToLastBuild: true,
                        keepAll: true,
                        reportDir: 'test-results/i18n-migration',
                        reportFiles: 'test-suite-result.html',
                        reportName: 'I18n Migration Report'
                    ])
                }
            }
        }
    }
}
```

## Dépannage

### Problèmes Courants

#### Tests qui Échouent

1. **Timeout** : Augmenter `testTimeout` dans la configuration
2. **Mémoire** : Réduire le nombre de threads ou utiliser `singleThread: true`
3. **Mocks** : Vérifier que tous les mocks sont correctement configurés

#### Erreurs de Configuration

1. **Vitest non trouvé** : `npm install --save-dev vitest`
2. **JSdom manquant** : `npm install --save-dev jsdom`
3. **Coverage provider** : `npm install --save-dev @vitest/coverage-v8`

#### Problèmes de Performance

1. **Tests lents** : Utiliser `--reporter=basic` pour moins de verbosité
2. **Mémoire élevée** : Réduire `maxThreads` dans la configuration
3. **Timeouts fréquents** : Vérifier les mocks et éviter les vraies opérations I/O

### Debug

```bash
# Mode debug avec logs détaillés
DEBUG=1 npx vitest run src/test/i18n-migration/ --reporter=verbose

# Test d'un seul fichier avec debug
npx vitest run src/test/i18n-migration/audit-service.test.ts --reporter=verbose

# Profiling de performance
npx vitest run --reporter=verbose --coverage.enabled=false
```

### Logs et Monitoring

Les tests génèrent des logs détaillés dans :
- Console pendant l'exécution
- `test-results/i18n-migration/test-execution.log`
- Rapports HTML avec détails des échecs

## Maintenance

### Mise à Jour des Baselines

```bash
# Recréer la baseline TypeScript après corrections
rm test-results/i18n-migration-baseline.json
npm run test:i18n-migration

# Mettre à jour les seuils de couverture
# Éditer vitest.i18n-migration.config.ts
```

### Ajout de Nouveaux Tests

1. Créer le fichier de test dans `src/test/i18n-migration/`
2. Suivre la structure existante avec `describe` et `it`
3. Ajouter les mocks appropriés
4. Mettre à jour ce README si nécessaire

### Évolution des Seuils

Les seuils peuvent être ajustés selon l'évolution du projet :
- **Couverture** : Augmenter progressivement vers 85%+
- **Performance** : Ajuster selon la complexité des migrations
- **Qualité** : Maintenir 0 nouvelle erreur TypeScript

## Ressources

- [Documentation Vitest](https://vitest.dev/)
- [Guide des Mocks](https://vitest.dev/guide/mocking.html)
- [Configuration Coverage](https://vitest.dev/config/#coverage)
- [Intégration CI](https://vitest.dev/guide/ci.html)

Cette suite de tests garantit que la migration i18n se déroule sans régression et maintient la qualité du code à un niveau élevé.