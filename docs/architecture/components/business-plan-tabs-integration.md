# Intégration des Composants dans les Onglets Business Plan

## Vue d'ensemble

Cette documentation décrit l'intégration complète des composants Matrix et Roadmap dans les onglets du Business Plan, permettant une expérience utilisateur fluide et cohérente.

## Architecture

### Composants Principaux

#### 1. BusinessPlanTabs
- **Localisation** : `src/lib/components/domains/business-plan/BusinessPlanTabs.svelte`
- **Rôle** : Composant principal gérant les onglets et l'état global
- **Fonctionnalités** :
  - Gestion des onglets (SWOT, Matrix, Roadmap)
  - Chargement lazy des données
  - Cache intelligent avec invalidation
  - Gestion d'état centralisée

#### 2. MatrixTabWrapper
- **Localisation** : `src/lib/components/domains/business-plan/MatrixTabWrapper.svelte`
- **Rôle** : Wrapper pour l'intégration du composant Matrix
- **États gérés** :
  - `loading` : Chargement des données
  - `error` : Gestion des erreurs avec retry
  - `data` : Affichage du composant MatrixGrid
  - `empty` : Interface d'invitation à la création

#### 3. RoadmapTabWrapper
- **Localisation** : `src/lib/components/domains/business-plan/RoadmapTabWrapper.svelte`
- **Rôle** : Wrapper pour l'intégration du composant Roadmap
- **États gérés** :
  - `loading` : Chargement des données
  - `error` : Gestion des erreurs avec retry
  - `data` : Affichage du composant RoadmapView
  - `empty` : Interface d'invitation à la création

### Services

#### 1. TabDataManager
- **Localisation** : `src/lib/services/tab-data-manager.service.ts`
- **Rôle** : Gestion centralisée des données et du cache
- **Fonctionnalités** :
  - Cache intelligent avec TTL
  - Invalidation automatique
  - Gestion des erreurs
  - Optimisation des performances

#### 2. NavigationContextService
- **Localisation** : `src/lib/services/navigation-context.service.ts`
- **Rôle** : Gestion de la navigation contextuelle
- **Fonctionnalités** :
  - Construction d'URLs avec contexte de retour
  - Parsing des paramètres de navigation
  - Gestion des redirections après création/édition

#### 3. ErrorHandler
- **Localisation** : `src/lib/services/error-handler.service.ts`
- **Rôle** : Gestion centralisée des erreurs
- **Stratégies** :
  - Retry automatique pour erreurs réseau
  - Fallback pour erreurs non récupérables
  - Messages utilisateur contextuels

## Flux d'Utilisation

### 1. Navigation vers un Onglet

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant BPT as BusinessPlanTabs
    participant TDM as TabDataManager
    participant API as API Backend
    participant MW as MatrixWrapper

    U->>BPT: Clic sur onglet Matrix
    BPT->>TDM: loadMatrixData(businessPlanId)
    TDM->>TDM: Vérifier cache
    alt Cache valide
        TDM-->>BPT: Données depuis cache
    else Cache expiré/absent
        TDM->>API: GET /api/solution-matrices?businessPlanId=xxx
        API-->>TDM: Données Matrix
        TDM->>TDM: Mettre en cache
        TDM-->>BPT: Données Matrix
    end
    BPT->>MW: Passer données + état
    MW-->>U: Affichage Matrix
```

### 2. Création d'un Nouvel Élément

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant MW as MatrixWrapper
    participant NCS as NavigationContextService
    participant CP as CreatePage
    participant BPT as BusinessPlanTabs

    U->>MW: Clic "Créer Matrix"
    MW->>NCS: buildCreateUrl('matrix', context)
    NCS-->>MW: URL avec contexte
    MW->>CP: Navigation vers création
    CP->>CP: Création Matrix
    CP->>NCS: handleReturn(context)
    NCS->>BPT: Retour vers onglet Matrix
    BPT->>BPT: Invalidation cache + rechargement
```

### 3. Édition d'un Élément Existant

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant MW as MatrixWrapper
    participant NCS as NavigationContextService
    participant EP as EditPage
    participant BPT as BusinessPlanTabs

    U->>MW: Clic "Modifier Matrix"
    MW->>NCS: buildEditUrl('matrix', id, context)
    NCS-->>MW: URL avec contexte
    MW->>EP: Navigation vers édition
    EP->>EP: Modification Matrix
    EP->>NCS: handleReturn(context)
    NCS->>BPT: Retour vers onglet Matrix
    BPT->>BPT: Invalidation cache + rechargement
```

## Gestion des États

### États des Composants Wrapper

```typescript
interface WrapperState {
  loading: boolean;
  error: EnrichedError | string | null;
  data: Matrix | Roadmap | null;
  isEmpty: boolean;
}
```

### États de Cache

```typescript
interface CacheState {
  data: any;
  timestamp: number;
  isStale: boolean;
  ttl: number;
}
```

## Gestion des Erreurs

### Types d'Erreurs

1. **Erreurs Réseau** : Retry automatique avec backoff
2. **Erreurs 404** : Affichage interface de création
3. **Erreurs 401/403** : Redirection vers authentification
4. **Erreurs 500** : Message d'erreur avec option retry

### Interface d'Erreur Enrichie

```typescript
interface EnrichedError {
  message: string;
  code: string;
  context: Record<string, any>;
  userMessage: string;
  actionLabel?: string;
  canRetry: boolean;
  timestamp: string;
}
```

## Optimisations de Performance

### 1. Chargement Lazy
- Les données ne sont chargées qu'au clic sur l'onglet
- Cache intelligent pour éviter les rechargements

### 2. Debouncing
- Évite les appels API multiples lors de changements rapides d'onglets
- Délai configurable (défaut: 300ms)

### 3. Préchargement
- Préchargement en arrière-plan des onglets adjacents
- Priorité basée sur l'usage utilisateur

### 4. Memoization
- Cache des résultats de calculs coûteux
- Invalidation automatique lors des changements

## Configuration

### Variables d'Environnement

```bash
# Cache TTL (en millisecondes)
VITE_CACHE_TTL=300000

# Délai de debouncing (en millisecondes)
VITE_DEBOUNCE_DELAY=300

# Activation du préchargement
VITE_ENABLE_PRELOADING=true

# Nombre maximum de tentatives de retry
VITE_MAX_RETRIES=3
```

### Configuration par Défaut

```typescript
const DEFAULT_CONFIG = {
  cacheTTL: 5 * 60 * 1000, // 5 minutes
  debounceDelay: 300,
  enablePreloading: true,
  maxRetries: 3,
  retryDelay: 1000
};
```

## Tests

### Tests Unitaires
- Composants wrapper : États et événements
- Services : Logique métier et gestion d'erreurs
- Hooks : Performance et cache

### Tests d'Intégration
- Flux complets utilisateur
- Navigation contextuelle
- Gestion des erreurs end-to-end

### Tests de Performance
- Temps de chargement < 2 secondes
- Efficacité du cache
- Optimisation mémoire

## Compatibilité

### Compatibilité Ascendante
- Les composants Matrix et Roadmap existants restent inchangés
- Les APIs existantes sont étendues, pas modifiées
- Les URLs existantes continuent de fonctionner

### Migration
- Aucune migration nécessaire pour les utilisateurs
- Les données existantes sont automatiquement associées
- Transition transparente vers la nouvelle interface

## Maintenance

### Monitoring
- Métriques de performance des onglets
- Taux d'erreur et types d'erreurs
- Efficacité du cache

### Logs
- Erreurs de chargement des données
- Échecs de navigation contextuelle
- Problèmes de performance

### Alertes
- Temps de chargement > 5 secondes
- Taux d'erreur > 5%
- Échec de cache > 10%

## Dépannage

### Problèmes Courants

#### 1. Données ne se chargent pas
- Vérifier la connectivité réseau
- Contrôler les permissions utilisateur
- Examiner les logs d'erreur

#### 2. Navigation contextuelle échoue
- Vérifier les paramètres d'URL
- Contrôler la configuration des routes
- Examiner les logs de navigation

#### 3. Performance dégradée
- Vérifier l'efficacité du cache
- Contrôler la taille des données
- Examiner les métriques de performance

### Commandes de Debug

```bash
# Activer les logs de debug
VITE_DEBUG_TABS=true npm run dev

# Désactiver le cache pour debug
VITE_DISABLE_CACHE=true npm run dev

# Activer les métriques de performance
VITE_PERFORMANCE_METRICS=true npm run dev
```

## Évolutions Futures

### Améliorations Prévues
1. **Synchronisation temps réel** : WebSocket pour mises à jour live
2. **Offline support** : Cache persistant pour usage hors ligne
3. **Personnalisation** : Ordre des onglets configurable
4. **Analytics** : Métriques d'usage détaillées

### Extensibilité
- Architecture modulaire pour nouveaux onglets
- API standardisée pour intégration de composants
- Système de plugins pour fonctionnalités avancées