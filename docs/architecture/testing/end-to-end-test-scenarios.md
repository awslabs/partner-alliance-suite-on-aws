# Scénarios de Tests End-to-End

## Vue d'ensemble

Ce document décrit les scénarios de tests end-to-end pour valider l'intégration complète des composants Matrix et Roadmap dans les onglets Business Plan.

## Scénarios Principaux

### Scénario 1 : Navigation et Chargement des Onglets

#### Objectif
Valider que la navigation entre les onglets fonctionne correctement avec chargement des données appropriées.

#### Pré-conditions
- Utilisateur authentifié avec permissions appropriées
- Business Plan existant avec ID `bp-test-123`
- Au moins une Matrix associée au Business Plan
- Au moins une Roadmap associée au Business Plan

#### Étapes de Test

```gherkin
Feature: Navigation entre onglets Business Plan

Scenario: Chargement initial de l'onglet SWOT
  Given l'utilisateur est sur la page "/dashboard/business-plan/bp-test-123"
  When la page se charge
  Then l'onglet "SWOT" doit être actif par défaut
  And les données SWOT doivent être affichées
  And l'URL doit contenir "?tab=swot"

Scenario: Navigation vers l'onglet Matrix
  Given l'utilisateur est sur l'onglet SWOT du Business Plan
  When l'utilisateur clique sur l'onglet "Matrix"
  Then l'onglet "Matrix" devient actif
  And un indicateur de chargement s'affiche
  And les données Matrix se chargent et s'affichent
  And l'URL se met à jour avec "?tab=matrix"
  And le temps de chargement est inférieur à 2 secondes

Scenario: Navigation vers l'onglet Roadmap
  Given l'utilisateur est sur l'onglet Matrix du Business Plan
  When l'utilisateur clique sur l'onglet "Roadmap"
  Then l'onglet "Roadmap" devient actif
  And un indicateur de chargement s'affiche
  And les données Roadmap se chargent et s'affichent
  And l'URL se met à jour avec "?tab=roadmap"
  And le temps de chargement est inférieur à 2 secondes
```

#### Critères de Succès
- ✅ Navigation fluide entre onglets
- ✅ Chargement des données < 2 secondes
- ✅ URL mise à jour correctement
- ✅ État visuel cohérent

### Scénario 2 : Création d'une Nouvelle Matrix depuis Business Plan

#### Objectif
Valider le flux complet de création d'une Matrix depuis l'onglet Business Plan avec retour contextuel.

#### Pré-conditions
- Utilisateur authentifié avec permissions de création
- Business Plan existant sans Matrix associée

#### Étapes de Test

```gherkin
Feature: Création Matrix depuis Business Plan

Scenario: Création Matrix depuis état vide
  Given l'utilisateur est sur l'onglet Matrix du Business Plan "bp-test-123"
  And aucune Matrix n'est associée au Business Plan
  When l'interface d'état vide s'affiche
  And l'utilisateur clique sur "Créer une Matrix"
  Then l'utilisateur est redirigé vers "/dashboard/matrix/create"
  And l'URL contient les paramètres "returnTo=business-plan&businessPlanId=bp-test-123&tab=matrix"
  And le champ businessPlanId est pré-rempli avec "bp-test-123"

Scenario: Remplissage et sauvegarde de la Matrix
  Given l'utilisateur est sur la page de création Matrix avec contexte Business Plan
  When l'utilisateur saisit le nom "Matrix Test E2E"
  And l'utilisateur saisit la description "Matrix créée via test E2E"
  And l'utilisateur ajoute des verticales ["Produit A", "Produit B"]
  And l'utilisateur ajoute des horizontales ["Marché 1", "Marché 2"]
  And l'utilisateur clique sur "Sauvegarder"
  Then la Matrix est créée avec succès
  And l'utilisateur est automatiquement redirigé vers "/dashboard/business-plan/bp-test-123?tab=matrix"
  And la nouvelle Matrix s'affiche dans l'onglet
  And un message de succès confirme la création

Scenario: Annulation de création
  Given l'utilisateur est sur la page de création Matrix avec contexte Business Plan
  When l'utilisateur clique sur "Annuler"
  Then l'utilisateur est redirigé vers "/dashboard/business-plan/bp-test-123?tab=matrix"
  And l'état vide s'affiche à nouveau
  And aucune Matrix n'a été créée
```

#### Critères de Succès
- ✅ Redirection correcte vers création
- ✅ Paramètres de contexte présents
- ✅ Pré-remplissage automatique
- ✅ Retour automatique après sauvegarde
- ✅ Gestion de l'annulation

### Scénario 3 : Édition d'une Matrix Existante

#### Objectif
Valider le flux d'édition d'une Matrix existante avec retour contextuel vers le Business Plan.

#### Pré-conditions
- Matrix existante associée au Business Plan
- Utilisateur avec permissions d'édition

#### Étapes de Test

```gherkin
Feature: Édition Matrix depuis Business Plan

Scenario: Accès à l'édition depuis l'onglet
  Given l'utilisateur est sur l'onglet Matrix du Business Plan "bp-test-123"
  And une Matrix "matrix-test-456" est affichée
  When l'utilisateur clique sur le bouton "Modifier"
  Then l'utilisateur est redirigé vers "/dashboard/matrix/matrix-test-456/edit"
  And l'URL contient les paramètres de contexte Business Plan
  And le formulaire d'édition est pré-rempli avec les données existantes

Scenario: Modification et sauvegarde
  Given l'utilisateur est sur la page d'édition Matrix avec contexte Business Plan
  When l'utilisateur modifie le nom en "Matrix Test E2E Modifiée"
  And l'utilisateur ajoute une nouvelle verticale "Produit C"
  And l'utilisateur modifie une cellule existante
  And l'utilisateur clique sur "Sauvegarder"
  Then les modifications sont sauvegardées
  And l'utilisateur est redirigé vers "/dashboard/business-plan/bp-test-123?tab=matrix"
  And la Matrix modifiée s'affiche avec les nouvelles données
  And un message de succès confirme la modification

Scenario: Annulation des modifications
  Given l'utilisateur est sur la page d'édition Matrix avec contexte Business Plan
  And l'utilisateur a fait des modifications non sauvegardées
  When l'utilisateur clique sur "Annuler"
  Then une confirmation d'annulation s'affiche
  When l'utilisateur confirme l'annulation
  Then l'utilisateur est redirigé vers "/dashboard/business-plan/bp-test-123?tab=matrix"
  And la Matrix s'affiche sans les modifications
```

#### Critères de Succès
- ✅ Accès correct à l'édition
- ✅ Pré-remplissage des données
- ✅ Sauvegarde des modifications
- ✅ Retour contextuel fonctionnel
- ✅ Gestion de l'annulation

### Scénario 4 : Gestion des Erreurs et Récupération

#### Objectif
Valider la gestion robuste des erreurs et les mécanismes de récupération.

#### Étapes de Test

```gherkin
Feature: Gestion des erreurs

Scenario: Erreur de réseau lors du chargement
  Given l'utilisateur est sur l'onglet Matrix du Business Plan
  And le réseau est temporairement indisponible
  When l'onglet tente de charger les données
  Then un message d'erreur réseau s'affiche
  And un bouton "Réessayer" est disponible
  When le réseau redevient disponible
  And l'utilisateur clique sur "Réessayer"
  Then les données se chargent correctement

Scenario: Matrix non trouvée (404)
  Given l'utilisateur est sur l'onglet Matrix du Business Plan
  And aucune Matrix n'est associée au Business Plan
  When l'onglet tente de charger les données
  Then un message "Aucune Matrix trouvée" s'affiche
  And un bouton "Créer une Matrix" est disponible
  When l'utilisateur clique sur "Créer une Matrix"
  Then le flux de création se lance avec le contexte approprié

Scenario: Erreur de permissions (403)
  Given l'utilisateur n'a pas les permissions de lecture Matrix
  When l'utilisateur accède à l'onglet Matrix du Business Plan
  Then un message d'erreur de permissions s'affiche
  And aucun bouton d'action n'est disponible
  And un lien vers le support est fourni

Scenario: Erreur serveur (500)
  Given le serveur rencontre une erreur interne
  When l'utilisateur accède à l'onglet Matrix
  Then un message d'erreur serveur s'affiche
  And un bouton "Réessayer" est disponible
  And un lien vers le support est fourni
  When l'utilisateur clique sur "Réessayer"
  Then une nouvelle tentative est effectuée avec délai
```

#### Critères de Succès
- ✅ Messages d'erreur clairs et contextuels
- ✅ Options de récupération appropriées
- ✅ Retry automatique pour erreurs temporaires
- ✅ Escalation vers support si nécessaire

### Scénario 5 : Performance et Cache

#### Objectif
Valider les performances et l'efficacité du système de cache.

#### Étapes de Test

```gherkin
Feature: Performance et Cache

Scenario: Premier chargement et mise en cache
  Given l'utilisateur accède pour la première fois à l'onglet Matrix
  When les données se chargent
  Then le temps de chargement est inférieur à 2 secondes
  And les données sont mises en cache localement
  And les métriques de performance sont enregistrées

Scenario: Chargement depuis le cache
  Given les données Matrix sont en cache
  When l'utilisateur revient sur l'onglet Matrix
  Then les données s'affichent immédiatement (< 100ms)
  And aucun appel API n'est effectué
  And l'indicateur de cache est visible (mode debug)

Scenario: Invalidation du cache après modification
  Given les données Matrix sont en cache
  When l'utilisateur modifie la Matrix via l'édition
  And revient sur l'onglet Matrix
  Then le cache est automatiquement invalidé
  And les nouvelles données sont chargées depuis l'API
  And le cache est mis à jour avec les nouvelles données

Scenario: Préchargement des onglets adjacents
  Given l'utilisateur est sur l'onglet SWOT
  When les données SWOT sont chargées
  Then le préchargement des onglets Matrix et Roadmap commence
  And le préchargement se fait en arrière-plan sans impact UX
  When l'utilisateur clique sur l'onglet Matrix
  Then les données s'affichent quasi-instantanément
```

#### Critères de Succès
- ✅ Temps de chargement initial < 2s
- ✅ Chargement depuis cache < 100ms
- ✅ Invalidation automatique du cache
- ✅ Préchargement efficace

### Scénario 6 : Navigation par URL Directe

#### Objectif
Valider l'accès direct aux onglets via URL et la persistance de l'état.

#### Étapes de Test

```gherkin
Feature: Navigation par URL directe

Scenario: Accès direct à l'onglet Matrix
  Given l'utilisateur n'est pas sur la page Business Plan
  When l'utilisateur navigue directement vers "/dashboard/business-plan/bp-test-123?tab=matrix"
  Then la page Business Plan se charge
  And l'onglet Matrix est automatiquement sélectionné
  And les données Matrix se chargent et s'affichent

Scenario: Partage d'URL avec onglet spécifique
  Given l'utilisateur est sur l'onglet Roadmap du Business Plan
  When l'utilisateur copie l'URL actuelle
  And partage cette URL avec un autre utilisateur autorisé
  Then l'autre utilisateur accède directement à l'onglet Roadmap
  And les données appropriées s'affichent

Scenario: Rechargement de page avec préservation d'état
  Given l'utilisateur est sur l'onglet Matrix du Business Plan
  When l'utilisateur recharge la page (F5)
  Then la page se recharge
  And l'onglet Matrix reste sélectionné
  And les données Matrix se rechargent

Scenario: Navigation navigateur (précédent/suivant)
  Given l'utilisateur navigue entre plusieurs onglets
  When l'utilisateur utilise le bouton "Précédent" du navigateur
  Then l'onglet précédent est restauré
  And les données appropriées s'affichent
  When l'utilisateur utilise le bouton "Suivant"
  Then l'onglet suivant est restauré
```

#### Critères de Succès
- ✅ URLs directes fonctionnelles
- ✅ Partage d'URLs possible
- ✅ Rechargement préserve l'état
- ✅ Navigation navigateur supportée

### Scénario 7 : Workflow Complet Multi-Onglets

#### Objectif
Valider un workflow complet impliquant plusieurs onglets et actions.

#### Étapes de Test

```gherkin
Feature: Workflow complet Business Plan

Scenario: Création complète d'un Business Plan
  Given l'utilisateur a un Business Plan vide "bp-workflow-test"
  
  # Étape 1: Création SWOT
  When l'utilisateur accède à l'onglet SWOT
  And crée une analyse SWOT complète
  Then l'onglet SWOT est marqué comme complété
  
  # Étape 2: Création Matrix
  When l'utilisateur passe à l'onglet Matrix
  And crée une Matrix depuis l'état vide
  And revient automatiquement sur l'onglet Matrix
  Then la Matrix s'affiche correctement
  And l'onglet Matrix est marqué comme complété
  
  # Étape 3: Création Roadmap
  When l'utilisateur passe à l'onglet Roadmap
  And crée une Roadmap depuis l'état vide
  And revient automatiquement sur l'onglet Roadmap
  Then la Roadmap s'affiche correctement
  And l'onglet Roadmap est marqué comme complété
  
  # Étape 4: Validation finale
  Then tous les onglets sont marqués comme complétés
  And le Business Plan affiche un taux de completion de 100%
  And l'utilisateur peut naviguer librement entre tous les onglets

Scenario: Modification en cascade
  Given un Business Plan complet existe
  When l'utilisateur modifie la Matrix
  And cette modification impacte la Roadmap
  Then l'utilisateur est notifié de l'impact potentiel
  When l'utilisateur passe à l'onglet Roadmap
  Then les données sont à jour
  And les indicateurs de cohérence sont corrects
```

#### Critères de Succès
- ✅ Workflow complet sans interruption
- ✅ États de completion corrects
- ✅ Cohérence entre onglets
- ✅ Notifications appropriées

## Configuration des Tests

### Environnement de Test

```yaml
# cypress.config.js
export default {
  e2e: {
    baseUrl: 'http://localhost:3000',
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    viewportWidth: 1280,
    viewportHeight: 720,
    video: true,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 10000,
    requestTimeout: 10000,
    responseTimeout: 10000
  }
}
```

### Données de Test

```typescript
// cypress/fixtures/business-plan-test-data.json
{
  "businessPlan": {
    "id": "bp-test-123",
    "name": "Business Plan Test E2E",
    "description": "Business Plan pour tests end-to-end"
  },
  "matrix": {
    "name": "Matrix Test E2E",
    "description": "Matrix créée pour tests E2E",
    "verticals": ["Produit A", "Produit B"],
    "horizontals": ["Marché 1", "Marché 2"]
  },
  "roadmap": {
    "name": "Roadmap Test E2E",
    "description": "Roadmap créée pour tests E2E",
    "startDate": "2024-01-01",
    "endDate": "2024-12-31"
  }
}
```

### Commandes Personnalisées

```typescript
// cypress/support/commands.ts
declare global {
  namespace Cypress {
    interface Chainable {
      loginAsTestUser(): Chainable<void>
      createTestBusinessPlan(): Chainable<string>
      navigateToBusinessPlanTab(businessPlanId: string, tab: string): Chainable<void>
      waitForTabToLoad(): Chainable<void>
      cleanupTestData(): Chainable<void>
    }
  }
}

Cypress.Commands.add('loginAsTestUser', () => {
  cy.request({
    method: 'POST',
    url: '/api/auth/login',
    body: {
      email: 'test@example.com',
      password: 'test123'
    }
  }).then((response) => {
    window.localStorage.setItem('authToken', response.body.token);
  });
});

Cypress.Commands.add('createTestBusinessPlan', () => {
  return cy.request({
    method: 'POST',
    url: '/api/business-plans',
    headers: {
      'Authorization': `Bearer ${window.localStorage.getItem('authToken')}`
    },
    body: {
      name: 'Test Business Plan E2E',
      description: 'Created for E2E testing'
    }
  }).then((response) => {
    return response.body.id;
  });
});

Cypress.Commands.add('navigateToBusinessPlanTab', (businessPlanId: string, tab: string) => {
  cy.visit(`/dashboard/business-plan/${businessPlanId}?tab=${tab}`);
});

Cypress.Commands.add('waitForTabToLoad', () => {
  cy.get('[data-testid="loading-spinner"]', { timeout: 1000 }).should('not.exist');
  cy.get('[data-testid="tab-content"]').should('be.visible');
});
```

## Exécution des Tests

### Scripts NPM

```json
{
  "scripts": {
    "test:e2e": "cypress run",
    "test:e2e:open": "cypress open",
    "test:e2e:ci": "cypress run --record --key $CYPRESS_RECORD_KEY",
    "test:e2e:smoke": "cypress run --spec 'cypress/e2e/smoke/**/*'",
    "test:e2e:full": "cypress run --spec 'cypress/e2e/**/*'"
  }
}
```

### Pipeline CI/CD

```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  e2e-tests:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:13
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build application
        run: npm run build
      
      - name: Start application
        run: npm start &
        
      - name: Wait for application
        run: npx wait-on http://localhost:3000
      
      - name: Run E2E tests
        run: npm run test:e2e:ci
        env:
          CYPRESS_RECORD_KEY: ${{ secrets.CYPRESS_RECORD_KEY }}
      
      - name: Upload screenshots
        uses: actions/upload-artifact@v3
        if: failure()
        with:
          name: cypress-screenshots
          path: cypress/screenshots
      
      - name: Upload videos
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: cypress-videos
          path: cypress/videos
```

## Métriques et Reporting

### Métriques Collectées

```typescript
interface E2EMetrics {
  testDuration: number;
  pageLoadTime: number;
  apiResponseTime: number;
  errorRate: number;
  cacheHitRate: number;
  userFlowCompletionRate: number;
}
```

### Dashboard de Résultats

- **Taux de Succès** : Pourcentage de tests passants
- **Temps d'Exécution** : Durée totale des tests
- **Performance** : Métriques de temps de réponse
- **Couverture** : Pourcentage de fonctionnalités testées
- **Tendances** : Évolution des métriques dans le temps

### Alertes

- **Échec de Test** : Notification immédiate
- **Dégradation Performance** : Alerte si > 20% plus lent
- **Taux d'Erreur Élevé** : Alerte si > 5%
- **Timeout Fréquent** : Alerte si > 3 timeouts par run

## Maintenance des Tests

### Bonnes Pratiques

1. **Tests Atomiques** : Chaque test est indépendant
2. **Données Isolées** : Cleanup automatique après chaque test
3. **Sélecteurs Stables** : Utilisation de data-testid
4. **Attentes Explicites** : Pas de wait() fixes
5. **Documentation** : Chaque test documenté

### Mise à Jour des Tests

1. **Nouveaux Features** : Tests ajoutés avant déploiement
2. **Modifications UI** : Sélecteurs mis à jour
3. **Changements API** : Mocks et fixtures actualisés
4. **Performance** : Seuils ajustés si nécessaire

Cette suite de tests end-to-end garantit la qualité et la fiabilité de l'intégration des composants dans les onglets Business Plan, couvrant tous les aspects critiques de l'expérience utilisateur.