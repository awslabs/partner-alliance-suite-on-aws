# Document de Conception - Intégration des Composants dans les Onglets Business Plan

## Aperçu

Cette fonctionnalité vise à intégrer correctement les composants existants `MatrixGrid` et `RoadmapView` dans les onglets du Business Plan. Actuellement, les onglets affichent seulement des messages informatifs, mais ne chargent pas les composants réels avec les données. L'objectif est de créer une expérience utilisateur fluide où les utilisateurs peuvent visualiser et interagir avec leurs matrices et roadmaps directement depuis la page de détails du Business Plan.

## Architecture

L'architecture s'appuie sur les composants existants et les services déjà en place, en ajoutant une couche d'intégration dans le composant `BusinessPlanTabs`.

```mermaid
graph TD
    BusinessPlanPage[Page Business Plan] --> BusinessPlanTabs[Composant BusinessPlanTabs]
    BusinessPlanTabs --> SwotTab[Onglet SWOT]
    BusinessPlanTabs --> MatrixTab[Onglet Matrice]
    BusinessPlanTabs --> RoadmapTab[Onglet Roadmap]
    
    MatrixTab --> MatrixGrid[Composant MatrixGrid Existant]
    RoadmapTab --> RoadmapView[Composant RoadmapView Existant]
    SwotTab --> SwotDisplay[Composant SwotDisplay Existant]
    
    MatrixGrid --> MatrixService[Service SolutionMatrix]
    RoadmapView --> MatrixService
    SwotDisplay --> SwotService[Service SWOT]
    
    MatrixService --> DynamoDB[Tables DynamoDB]
    SwotService --> DynamoDB
    
    subgraph "Services de Données"
        MatrixService --> MatrixAPI[API Matrices]
        SwotService --> SwotAPI[API SWOT]
        BusinessPlanService[Service Business Plan] --> BusinessPlanAPI[API Business Plans]
    end
```

### Flux de Données pour le Chargement des Onglets

```mermaid
sequenceDiagram
    participant User as Utilisateur
    participant Tabs as BusinessPlanTabs
    participant MatrixService as Service Matrix
    participant RoadmapService as Service Roadmap
    participant API as Backend API
    
    User->>Tabs: Clique sur onglet "Matrice"
    Tabs->>Tabs: Vérifie cache local
    alt Données en cache
        Tabs->>User: Affiche MatrixGrid avec données
    else Pas de cache
        Tabs->>MatrixService: getByBusinessPlanId(businessPlanId)
        MatrixService->>API: GET /api/solution-matrices?businessPlanId=xxx
        API->>MatrixService: Retourne données matrice
        MatrixService->>Tabs: Données matrice
        Tabs->>User: Affiche MatrixGrid avec données
    end
    
    User->>Tabs: Clique sur "Modifier"
    Tabs->>User: Redirige vers /dashboard/matrix/{id}/edit?returnTo=business-plan/{bpId}&tab=matrix
```

### Architecture des Composants

```mermaid
graph TD
    BusinessPlanTabs --> TabsState[État des Onglets]
    TabsState --> ActiveTab[Onglet Actif]
    TabsState --> DataCache[Cache des Données]
    TabsState --> LoadingStates[États de Chargement]
    
    BusinessPlanTabs --> TabContent[Contenu des Onglets]
    TabContent --> MatrixTabContent[Contenu Onglet Matrice]
    TabContent --> RoadmapTabContent[Contenu Onglet Roadmap]
    TabContent --> SwotTabContent[Contenu Onglet SWOT]
    
    MatrixTabContent --> MatrixWrapper[Wrapper Matrice]
    MatrixWrapper --> MatrixGrid
    MatrixWrapper --> MatrixActions[Actions Matrice]
    
    RoadmapTabContent --> RoadmapWrapper[Wrapper Roadmap]
    RoadmapWrapper --> RoadmapView
    RoadmapWrapper --> RoadmapActions[Actions Roadmap]
```

## Composants et Interfaces

### 1. Composant BusinessPlanTabs Étendu

```typescript
interface BusinessPlanTabsProps {
  businessPlan: BusinessPlanWithRelations;
  activeTab: 'swot' | 'matrix' | 'roadmap';
  onTabChange: (tab: 'swot' | 'matrix' | 'roadmap') => void;
}

interface BusinessPlanTabsState {
  activeTab: 'swot' | 'matrix' | 'roadmap';
  dataCache: {
    matrix?: SolutionMatrix;
    roadmap?: RoadmapConfig;
    swot?: SwotItem[];
  };
  loadingStates: {
    matrix: boolean;
    roadmap: boolean;
    swot: boolean;
  };
  errorStates: {
    matrix?: string;
    roadmap?: string;
    swot?: string;
  };
}
```

### 2. Services de Données

#### 2.1 Extension du Service SolutionMatrix

```typescript
interface SolutionMatrixService {
  // Méthodes existantes...
  
  // Nouvelles méthodes pour Business Plan
  getByBusinessPlanId(businessPlanId: string): Promise<SolutionMatrix | null>;
  createForBusinessPlan(businessPlanId: string, matrixData: CreateMatrixRequest): Promise<SolutionMatrix>;
  updateBusinessPlanAssociation(matrixId: string, businessPlanId: string): Promise<void>;
}
```

#### 2.2 Extension du Service Roadmap

```typescript
interface RoadmapService {
  // Nouvelles méthodes pour Business Plan
  getByBusinessPlanId(businessPlanId: string): Promise<RoadmapConfig | null>;
  createForBusinessPlan(businessPlanId: string, roadmapData: CreateRoadmapRequest): Promise<RoadmapConfig>;
  updateBusinessPlanAssociation(matrixId: string, businessPlanId: string): Promise<void>;
}
```

### 3. Composants Wrapper pour l'Intégration

#### 3.1 MatrixTabWrapper

```typescript
interface MatrixTabWrapperProps {
  businessPlanId: string;
  matrix?: SolutionMatrix;
  loading: boolean;
  error?: string;
  onEdit: (matrixId: string) => void;
  onCreate: () => void;
  onRefresh: () => void;
}
```

Structure du composant :

```svelte
<script lang="ts">
  import MatrixGrid from '$lib/components/solution-matrix/MatrixGrid.svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import ErrorAlert from '$lib/components/common/ErrorAlert.svelte';
  
  export let businessPlanId: string;
  export let matrix: SolutionMatrix | undefined;
  export let loading: boolean;
  export let error: string | undefined;
  export let onEdit: (matrixId: string) => void;
  export let onCreate: () => void;
  export let onRefresh: () => void;
</script>

{#if loading}
  <div class="flex justify-center items-center min-h-64">
    <LoadingSpinner size="lg" />
    <span class="ml-3">Chargement de la matrice...</span>
  </div>
{:else if error}
  <ErrorAlert 
    message={error} 
    onRetry={onRefresh}
    title="Erreur de chargement de la matrice"
  />
{:else if matrix}
  <div class="matrix-container">
    <div class="flex justify-between items-center mb-4">
      <div>
        <h4 class="text-lg font-semibold">{matrix.name}</h4>
        {#if matrix.description}
          <p class="text-sm text-base-content/70">{matrix.description}</p>
        {/if}
      </div>
      <div class="flex gap-2">
        <button class="btn btn-outline btn-sm" on:click={() => onEdit(matrix.id)}>
          <Icon name="pencil" size="sm" />
          Modifier
        </button>
        <button class="btn btn-ghost btn-sm" on:click={onRefresh}>
          <Icon name="refresh" size="sm" />
        </button>
      </div>
    </div>
    
    <div class="matrix-grid-container bg-base-100 rounded-lg border">
      <MatrixGrid {matrix} readonly={true} />
    </div>
  </div>
{:else}
  <div class="hero min-h-64">
    <div class="hero-content text-center">
      <div class="max-w-md">
        <Icon name="table" size="xl" className="mx-auto text-base-content/30 mb-4" />
        <h4 class="text-lg font-bold">Aucune matrice</h4>
        <p class="py-4 text-base-content/70 text-sm">
          Créez votre matrice des solutions pour croiser vos gammes de services avec vos groupes de clients.
        </p>
        <button class="btn btn-primary" on:click={onCreate}>
          <Icon name="plus" size="sm" />
          Créer une matrice
        </button>
      </div>
    </div>
  </div>
{/if}
```

#### 3.2 RoadmapTabWrapper

```typescript
interface RoadmapTabWrapperProps {
  businessPlanId: string;
  roadmap?: RoadmapConfig;
  loading: boolean;
  error?: string;
  onEdit: (matrixId: string) => void;
  onCreate: () => void;
  onRefresh: () => void;
}
```

Structure similaire au MatrixTabWrapper mais utilisant le composant `RoadmapView`.

### 4. Gestion de la Navigation Contextuelle

#### 4.1 Service de Navigation Étendu

```typescript
interface NavigationContextService {
  buildEditUrl(type: 'matrix' | 'roadmap', id: string, context: NavigationContext): string;
  buildCreateUrl(type: 'matrix' | 'roadmap', context: NavigationContext): string;
  parseReturnContext(url: string): NavigationContext | null;
  handleReturn(context: NavigationContext): void;
}

interface NavigationContext {
  businessPlanId: string;
  tab: 'swot' | 'matrix' | 'roadmap';
  returnUrl: string;
}

class NavigationContextService {
  buildEditUrl(type: 'matrix' | 'roadmap', id: string, context: NavigationContext): string {
    const baseUrl = `/dashboard/${type}/${id}/edit`;
    const params = new URLSearchParams({
      returnTo: 'business-plan',
      businessPlanId: context.businessPlanId,
      tab: context.tab
    });
    return `${baseUrl}?${params.toString()}`;
  }
  
  buildCreateUrl(type: 'matrix' | 'roadmap', context: NavigationContext): string {
    const baseUrl = `/dashboard/${type}/create`;
    const params = new URLSearchParams({
      returnTo: 'business-plan',
      businessPlanId: context.businessPlanId,
      tab: context.tab
    });
    return `${baseUrl}?${params.toString()}`;
  }
  
  parseReturnContext(url: string): NavigationContext | null {
    const urlObj = new URL(url, window.location.origin);
    const params = urlObj.searchParams;
    
    if (params.get('returnTo') !== 'business-plan') return null;
    
    const businessPlanId = params.get('businessPlanId');
    const tab = params.get('tab') as 'swot' | 'matrix' | 'roadmap';
    
    if (!businessPlanId || !tab) return null;
    
    return {
      businessPlanId,
      tab,
      returnUrl: `/dashboard/business-plan/${businessPlanId}?tab=${tab}`
    };
  }
  
  handleReturn(context: NavigationContext): void {
    goto(context.returnUrl);
  }
}
```

#### 4.2 Intégration dans les Pages d'Édition

Les pages d'édition existantes (`/dashboard/matrix/[id]/edit` et `/dashboard/roadmap/[id]/edit`) devront être étendues pour :

1. **Détecter le contexte de retour** dans les paramètres URL
2. **Associer automatiquement** les nouveaux éléments au Business Plan
3. **Rediriger correctement** après sauvegarde ou annulation

```typescript
// Dans +page.svelte des pages d'édition
onMount(() => {
  const returnContext = navigationService.parseReturnContext(window.location.href);
  if (returnContext) {
    // Stocker le contexte pour la redirection après sauvegarde
    currentReturnContext = returnContext;
  }
});

const handleSave = async (data: any) => {
  await service.save(data);
  
  if (currentReturnContext) {
    // Associer au Business Plan si c'est une création
    if (isCreating && currentReturnContext.businessPlanId) {
      await service.updateBusinessPlanAssociation(newId, currentReturnContext.businessPlanId);
    }
    
    // Rediriger vers le Business Plan
    navigationService.handleReturn(currentReturnContext);
  } else {
    // Comportement par défaut
    goto('/dashboard/matrix');
  }
};
```

## Modèles de Données

### 1. Extension des Types Existants

```typescript
// Extension du type SolutionMatrix existant
interface SolutionMatrix {
  // Propriétés existantes...
  businessPlanId?: string; // Nouvelle propriété pour l'association
}

// Extension du type RoadmapConfig existant
interface RoadmapConfig {
  // Propriétés existantes...
  businessPlanId?: string; // Nouvelle propriété pour l'association
}

// Type pour l'état des onglets
interface TabContentState {
  matrix?: {
    data: SolutionMatrix;
    loading: boolean;
    error?: string;
    lastLoaded: Date;
  };
  roadmap?: {
    data: RoadmapConfig;
    loading: boolean;
    error?: string;
    lastLoaded: Date;
  };
  swot?: {
    data: SwotItem[];
    loading: boolean;
    error?: string;
    lastLoaded: Date;
  };
}
```

### 2. Cache et Gestion d'État

```typescript
interface TabDataCache {
  businessPlanId: string;
  data: {
    matrix?: CachedData<SolutionMatrix>;
    roadmap?: CachedData<RoadmapConfig>;
    swot?: CachedData<SwotItem[]>;
  };
  lastUpdated: Date;
}

interface CachedData<T> {
  data: T;
  timestamp: Date;
  isStale: boolean;
}

class TabDataManager {
  private cache = new Map<string, TabDataCache>();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  
  async getMatrixData(businessPlanId: string): Promise<SolutionMatrix | null> {
    const cached = this.getCachedData(businessPlanId, 'matrix');
    if (cached && !this.isStale(cached)) {
      return cached.data;
    }
    
    const data = await this.matrixService.getByBusinessPlanId(businessPlanId);
    this.setCachedData(businessPlanId, 'matrix', data);
    return data;
  }
  
  async getRoadmapData(businessPlanId: string): Promise<RoadmapConfig | null> {
    const cached = this.getCachedData(businessPlanId, 'roadmap');
    if (cached && !this.isStale(cached)) {
      return cached.data;
    }
    
    const data = await this.roadmapService.getByBusinessPlanId(businessPlanId);
    this.setCachedData(businessPlanId, 'roadmap', data);
    return data;
  }
  
  invalidateCache(businessPlanId: string, type?: 'matrix' | 'roadmap' | 'swot'): void {
    if (type) {
      const cache = this.cache.get(businessPlanId);
      if (cache && cache.data[type]) {
        cache.data[type]!.isStale = true;
      }
    } else {
      this.cache.delete(businessPlanId);
    }
  }
  
  private isStale(cached: CachedData<any>): boolean {
    return cached.isStale || (Date.now() - cached.timestamp.getTime()) > this.CACHE_DURATION;
  }
}
```

## Gestion des Erreurs

### 1. Types d'Erreurs

| Type d'Erreur | Cause | Gestion |
|---------------|-------|---------|
| `NETWORK_ERROR` | Problème de connectivité | Retry automatique avec backoff |
| `NOT_FOUND` | Matrice/Roadmap introuvable | Message d'erreur + option de création |
| `UNAUTHORIZED` | Problème d'authentification | Redirection vers login |
| `VALIDATION_ERROR` | Données invalides | Message d'erreur spécifique |
| `SERVER_ERROR` | Erreur serveur | Message générique + retry |

### 2. Stratégies de Récupération

```typescript
interface ErrorRecoveryStrategy {
  canRetry: boolean;
  retryDelay: number;
  maxRetries: number;
  fallbackAction?: () => void;
}

class ErrorHandler {
  private retryStrategies: Map<string, ErrorRecoveryStrategy> = new Map([
    ['NETWORK_ERROR', { canRetry: true, retryDelay: 1000, maxRetries: 3 }],
    ['SERVER_ERROR', { canRetry: true, retryDelay: 2000, maxRetries: 2 }],
    ['NOT_FOUND', { canRetry: false, retryDelay: 0, maxRetries: 0, fallbackAction: () => this.showCreateOption() }],
    ['UNAUTHORIZED', { canRetry: false, retryDelay: 0, maxRetries: 0, fallbackAction: () => this.redirectToLogin() }]
  ]);
  
  async handleError(error: ApiError, context: ErrorContext): Promise<void> {
    const strategy = this.retryStrategies.get(error.type);
    
    if (strategy?.canRetry && context.retryCount < strategy.maxRetries) {
      await this.delay(strategy.retryDelay);
      return context.retryFunction();
    }
    
    if (strategy?.fallbackAction) {
      strategy.fallbackAction();
    } else {
      this.showGenericError(error.message);
    }
  }
}
```

## Intégration avec l'Existant

### 1. Modifications des Services Existants

#### 1.1 SolutionMatrixService

```typescript
// Ajout de méthodes pour Business Plan
class SolutionMatrixService {
  // Méthodes existantes...
  
  async getByBusinessPlanId(businessPlanId: string): Promise<SolutionMatrix | null> {
    const response = await this.apiClient.get(`/api/solution-matrices`, {
      params: { businessPlanId }
    });
    return response.data.length > 0 ? response.data[0] : null;
  }
  
  async createForBusinessPlan(businessPlanId: string, data: CreateMatrixRequest): Promise<SolutionMatrix> {
    const matrixData = { ...data, businessPlanId };
    return this.create(matrixData);
  }
  
  async updateBusinessPlanAssociation(matrixId: string, businessPlanId: string): Promise<void> {
    await this.apiClient.patch(`/api/solution-matrices/${matrixId}`, {
      businessPlanId
    });
  }
}
```

#### 1.2 Extension de l'API Backend

```typescript
// Nouveaux endpoints pour l'association Business Plan
GET /api/solution-matrices?businessPlanId={id} - Récupère la matrice d'un Business Plan
PATCH /api/solution-matrices/{id} - Met à jour l'association businessPlanId
GET /api/roadmaps?businessPlanId={id} - Récupère la roadmap d'un Business Plan (via matrice)
```

### 2. Modifications des Pages d'Édition

Les pages d'édition existantes devront être étendues pour :

1. **Détecter les paramètres de contexte** dans l'URL
2. **Gérer la redirection de retour** après sauvegarde
3. **Associer automatiquement** les nouveaux éléments au Business Plan

### 3. Mise à Jour des Indicateurs de Completion

Quand une matrice ou roadmap est créée/modifiée/supprimée, le système doit :

1. **Invalider le cache** des indicateurs de completion
2. **Recalculer les statuts** du Business Plan
3. **Mettre à jour l'affichage** dans la liste des Business Plans

## Stratégie de Test

### 1. Tests Unitaires

- **Composants Wrapper** : Rendu avec différents états (loading, error, data, empty)
- **Services de Données** : Méthodes de récupération et cache
- **Navigation Contextuelle** : Construction et parsing des URLs
- **Gestion d'Erreurs** : Stratégies de retry et fallback

### 2. Tests d'Intégration

- **Flux complet** : Clic onglet → Chargement → Affichage → Édition → Retour
- **Navigation contextuelle** : Création/édition avec retour au bon onglet
- **Cache et Performance** : Vérification du cache entre les onglets
- **Gestion d'erreurs** : Comportement en cas d'erreur réseau ou serveur

### 3. Tests End-to-End

- **Parcours utilisateur complet** : Business Plan → Onglet → Création → Retour
- **Persistance des données** : Vérification de la sauvegarde et récupération
- **Navigation navigateur** : Boutons précédent/suivant, refresh, bookmarks

## Considérations de Performance

### 1. Stratégies de Chargement

- **Lazy Loading** : Chargement des données seulement quand l'onglet est activé
- **Preloading** : Préchargement en arrière-plan des onglets non actifs
- **Cache Intelligent** : Mise en cache avec invalidation basée sur les modifications

### 2. Optimisations

- **Debouncing** : Éviter les appels API multiples lors de changements rapides d'onglets
- **Memoization** : Mise en cache des composants rendus
- **Virtual Scrolling** : Pour les grandes matrices (si nécessaire)

### 3. Métriques de Performance

- **Temps de chargement** des onglets < 2 secondes
- **Temps de transition** entre onglets < 500ms
- **Utilisation mémoire** optimisée avec nettoyage du cache

## Migration et Déploiement

### 1. Stratégie de Déploiement

1. **Phase 1** : Déploiement des nouveaux services et extensions API
2. **Phase 2** : Déploiement des composants wrapper et intégration
3. **Phase 3** : Mise à jour des pages d'édition pour la navigation contextuelle
4. **Phase 4** : Tests et validation complète

### 2. Compatibilité

- **Rétrocompatibilité** : Les fonctionnalités existantes continuent de fonctionner
- **Migration progressive** : Possibilité d'associer les matrices existantes aux Business Plans
- **Fallback** : Comportement par défaut si le contexte Business Plan n'est pas disponible

## Dépendances

- **Composants existants** : MatrixGrid, RoadmapView, SwotDisplay
- **Services existants** : SolutionMatrixService, SwotService
- **API Backend** : Extensions pour les associations Business Plan
- **Système de navigation** : Extension pour la gestion du contexte
- **Cache et état** : Système de gestion d'état pour les onglets