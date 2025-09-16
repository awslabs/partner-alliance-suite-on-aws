# Tests et Validation i18n

Ce répertoire contient tous les tests et outils de validation pour le système d'internationalisation (i18n) de l'application.

## Structure des Tests

```
frontend/src/lib/i18n/tests/
├── translations.test.ts          # Tests unitaires complets du système i18n
├── README.md                     # Ce fichier
└── fixtures/                     # Données de test (si nécessaire)
```

## Tests Unitaires

### `translations.test.ts`

Tests complets couvrant tous les aspects du système i18n :

#### 1. Validation des Clés dans Toutes les Langues
- ✅ Cohérence des structures entre `fr.json` et `en.json`
- ✅ Présence de toutes les clés communes traduites
- ✅ Validation des clés de navigation
- ✅ Structure des métriques du dashboard
- ✅ Détection des clés manquantes entre langues

#### 2. Système de Fallback
- ✅ Utilisation de la langue de fallback pour clés manquantes
- ✅ Fallback vers le français par défaut
- ✅ Maintien de la langue courante après fallback
- ✅ Fonction `translateWithFallback`

#### 3. Gestion d'Erreurs
- ✅ Enregistrement des erreurs de clés manquantes
- ✅ Gestion des erreurs d'interpolation
- ✅ Limitation du nombre d'erreurs stockées
- ✅ Statistiques d'erreur détaillées
- ✅ Effacement des erreurs

#### 4. Performance du Chargement
- ✅ Temps de chargement initial < 100ms
- ✅ Changement de langue < 50ms
- ✅ Traductions multiples efficaces
- ✅ Mise en cache des traductions

#### 5. Fonctions Utilitaires
- ✅ Vérification d'existence des traductions
- ✅ Formatage des nombres selon locale
- ✅ Formatage des dates selon locale
- ✅ Gestion de la pluralisation

#### 6. Gestion des Locales
- ✅ Récupération de la locale courante
- ✅ Vérification de disponibilité des locales
- ✅ Liste des locales disponibles
- ✅ Ajout dynamique de nouvelles locales

#### 7. Stores Svelte
- ✅ Stores réactifs pour les erreurs
- ✅ Store d'état de chargement
- ✅ Store de configuration de locale courante
- ✅ Réactivité aux changements de locale

#### 8. Configuration
- ✅ Configuration valide
- ✅ Locales supportées valides

#### 9. Tests d'Intégration
- ✅ Initialisation complète du système
- ✅ Workflow complet de changement de langue
- ✅ Performance avec nombreuses traductions

## Exécution des Tests

### Tests Locaux

```bash
# Tous les tests i18n
npm run i18n:test

# Tests en mode watch
npm run i18n:test:watch

# Tests avec couverture
npm run test:coverage -- src/lib/i18n/tests/

# Tests spécifiques
npm run test -- src/lib/i18n/tests/translations.test.ts
```

### Tests CI/CD

```bash
# Validation complète pour CI
npm run i18n:check:ci

# Tests avec rapport JUnit
npm run i18n:test:ci

# Validation avec configuration CI
npx ts-node src/lib/i18n/scripts/validate-ci.ts ci
```

## Métriques de Performance

Les tests incluent des vérifications de performance avec les seuils suivants :

- **Chargement initial** : < 100ms
- **Changement de langue** : < 50ms
- **Traductions multiples** : < 10ms pour 7 clés
- **300 traductions** : < 100ms

## Configuration des Tests

### Environnements

Les tests s'adaptent automatiquement à l'environnement :

- **Development** : Seuils plus permissifs
- **CI/CD** : Validation stricte avec rapports
- **Production** : Validation maximale

### Mocks

Les tests utilisent des mocks pour :

- `localStorage` : Simulation du stockage de préférences
- `navigator` : Simulation de la détection de langue
- `console` : Capture des logs pour validation

## Rapports de Test

### Formats Supportés

- **JSON** : Résultats détaillés pour analyse
- **JUnit XML** : Intégration CI/CD
- **HTML** : Rapports visuels
- **GitHub** : Commentaires automatiques sur PR

### Localisation des Rapports

```
test-results/
├── i18n-results.xml              # Rapport JUnit
├── i18n-coverage/                # Couverture de code
└── performance-results.json      # Métriques de performance

reports/
├── i18n-validation-report.json   # Rapport de validation
├── audit.json                    # Résultats d'audit
└── github-comment.md             # Commentaire GitHub
```

## Intégration CI/CD

### GitHub Actions

Le workflow `.github/workflows/i18n-validation.yml` exécute :

1. **Validation des traductions** : Structure et cohérence
2. **Tests unitaires** : Tous les tests i18n
3. **Audit de texte** : Détection de texte codé en dur
4. **Tests de performance** : Vérification des seuils
5. **Génération de rapports** : Artefacts et commentaires

### Pre-commit Hooks

Les hooks de pre-commit valident :

- Structure des fichiers JSON de traduction
- Cohérence des clés entre langues
- Tests unitaires i18n
- Détection de nouveau texte codé en dur

## Dépannage

### Tests qui Échouent

1. **Clés manquantes** : Vérifier la cohérence entre `fr.json` et `en.json`
2. **Performance** : Vérifier les seuils dans `validation.config.ts`
3. **Mocks** : S'assurer que les mocks sont correctement configurés

### Erreurs Communes

```bash
# Erreur de module non trouvé
npm install

# Erreur de TypeScript
npm run check:types

# Erreur de configuration
npm run i18n:validate
```

### Debug

```bash
# Tests avec logs détaillés
npm run test -- src/lib/i18n/tests/ --reporter=verbose

# Tests avec debug
DEBUG=1 npm run i18n:test

# Validation avec détails
npm run i18n:validate -- --verbose
```

## Contribution

### Ajouter de Nouveaux Tests

1. Ajouter les tests dans `translations.test.ts`
2. Suivre la structure existante avec `describe` et `it`
3. Utiliser les mocks appropriés
4. Inclure les tests de performance si nécessaire

### Modifier les Seuils

1. Éditer `config/validation.config.ts`
2. Ajuster selon l'environnement
3. Tester avec `npm run i18n:check`
4. Documenter les changements

### Nouveaux Formats de Rapport

1. Modifier `scripts/validate-ci.ts`
2. Ajouter le format dans `ValidationConfig`
3. Implémenter la génération
4. Tester en CI

## Ressources

- [Documentation svelte-i18n](https://github.com/kaisermann/svelte-i18n)
- [Guide Vitest](https://vitest.dev/guide/)
- [Configuration TypeScript](../../../tsconfig.json)
- [Workflow GitHub Actions](../../../../.github/workflows/i18n-validation.yml)