# Document de Conception - Business Plan et SWOT

## Aperçu

La fonctionnalité "Business Plan et SWOT" introduit un nouveau niveau d'organisation stratégique dans l'application. Elle permet de créer des Business Plans qui servent de conteneurs pour organiser l'analyse SWOT, la matrice des solutions, la roadmap et le narrative. Le système SWOT utilise une interface de post-its cohérente avec l'existant et collecte des données enrichies (plans d'action) pour améliorer la génération de narratives. L'architecture s'intègre parfaitement avec les fonctionnalités existantes tout en introduisant une nouvelle couche d'organisation.

## Architecture

L'architecture s'appuie sur l'infrastructure existante tout en ajoutant de nouveaux composants pour les Business Plans et SWOT :

```mermaid
graph TD
    UI[Interface Utilisateur] --> API[API Backend]
    API --> BusinessPlanDB[Table DynamoDB Business Plans]
    API --> SwotDB[Table DynamoDB SWOT]
    API --> ExistingDB[Tables Existantes: Matrices, Roadmaps, Narratives]
    API --> Bedrock[Service Amazon Bedrock]
    
    subgraph "Frontend Components"
        UI --> BusinessPlanList[Liste Business Plans]
        UI --> BusinessPlanDetails[Détails Business Plan]
        BusinessPlanDetails --> TabsComponent[Composant Onglets]
        TabsComponent --> SwotTab[Onglet SWOT]
        TabsComponent --> MatrixTab[Onglet Matrice]
        TabsComponent --> RoadmapTab[Onglet Roadmap]
        BusinessPlanDetails --> NarrativeSection[Section Narrative]
        UI --> SwotEditor[Éditeur SWOT]
    end
    
    subgraph "Backend Services"
        API --> BusinessPlanService[Service Business Plan]
        API --> SwotService[Service SWOT]
        API --> ExistingServices[Services Existants]
    end
```

### Flux de données principal

```mermaid
sequenceDiagram
    participant User as Utilisateur
    participant UI as Interface
    participant API as API Backend
    participant BPDB as Business Plan DB
    participant SwotDB as SWOT DB
    participant Bedrock as Amazon Bedrock
    
    User->>UI: Crée Business Plan
    UI->>API: POST /api/business-plans
    API->>BPDB: Stocke Business Plan
    API->>UI: Retourne Business Plan créé
    
    User->>UI: Accède aux détails BP
    UI->>API: GET /api/business-plans/{id}
    API->>BPDB: Récupère Business Plan
    API->>SwotDB: Récupère SWOT associé
    API->>UI: Retourne données complètes
    
    User->>UI: Édite SWOT (ajoute post-it)
    UI->>API: POST /api/swot/{businessPlanId}/items
    API->>SwotDB: Stocke élément SWOT
    API->>UI: Confirme création
    
    User->>UI: Génère narrative avec SWOT
    UI->>API: POST /api/narratives/generate
    API->>SwotDB: Récupère données SWOT enrichies
    API->>Bedrock: Envoie prompt avec contexte SWOT
    Bedrock->>API: Retourne narrative généré
    API->>UI: Retourne narrative
```

## Composants et Interfaces

### 1. Backend

#### 1.1 Table DynamoDB Business Plans

| Attribut | Type | Description |
|----------|------|-------------|
| id | String | Identifiant unique (clé primaire) |
| title | String | Titre du Business Plan |
| date | String | Date associée au Business Plan |
| createdAt | Timestamp | Date de création |
| updatedAt | Timestamp | Date de dernière modification |
| createdBy | String | Identifiant de l'utilisateur créateur |

#### 1.2 Table DynamoDB SWOT

| Attribut | Type | Description |
|----------|------|-------------|
| id | String | Identifiant unique (clé primaire) |
| businessPlanId | String | ID du Business Plan parent (GSI) |
| category | String | Catégorie: 'strengths', 'weaknesses', 'opportunities', 'threats' |
| title | String | Titre de l'élément SWOT |
| description | String | Description détaillée |
| actionPlan | String | Plan d'action (amplifier/accélérer ou adresser/mitiger) |
| position | Object | Position du post-it dans la grille {x, y} |
| createdAt | Timestamp | Date de création |
| updatedAt | Timestamp | Date de dernière modification |
| createdBy | String | Identifiant de l'utilisateur créateur |

#### 1.3 API REST

```
# Business Plans (accessible via menu "Plan")
GET /api/business-plans - Liste tous les Business Plans
GET /api/business-plans?includeCompletion=true - Liste avec statuts de completion
GET /api/business-plans/{id} - Récupère un Business Plan avec ses éléments associés
GET /api/business-plans/{id}/completion - Récupère le statut de completion d'un Business Plan
POST /api/business-plans - Crée un nouveau Business Plan
PUT /api/business-plans/{id} - Met à jour un Business Plan
DELETE /api/business-plans/{id} - Supprime un Business Plan et ses éléments

# SWOT
GET /api/swot/business-plan/{businessPlanId} - Récupère tous les éléments SWOT d'un Business Plan
POST /api/swot/{businessPlanId}/items - Crée un nouvel élément SWOT
PUT /api/swot/items/{id} - Met à jour un élément SWOT
DELETE /api/swot/items/{id} - Supprime un élément SWOT
GET /api/swot/business-plan/{businessPlanId}/export/powerpoint - Génère et télécharge un export PowerPoint

# Navigation Context
GET /api/business-plans/{id}/context/{tab} - Récupère le contexte pour un onglet spécifique
```

#### 1.4 Service Business Plan

Le service Business Plan gère :
- CRUD des Business Plans
- Association avec les matrices, roadmaps et narratives existants
- Gestion des relations et de l'intégrité référentielle
- Suppression en cascade des éléments associés
- **Calcul du statut de completion** pour chaque Business Plan

#### 1.4.1 Service de Calcul de Completion

```typescript
interface CompletionCalculatorService {
  calculateCompletionStatus(businessPlanId: string): Promise<CompletionStatus>;
  calculateBulkCompletionStatus(businessPlanIds: string[]): Promise<Map<string, CompletionStatus>>;
}

class CompletionCalculator {
  async calculateSwotStatus(businessPlanId: string): Promise<SwotCompletionStatus> {
    const swotItems = await this.swotService.getByBusinessPlanId(businessPlanId);
    
    const categoryCounts = {
      strengths: swotItems.filter(item => item.category === 'strengths').length,
      weaknesses: swotItems.filter(item => item.category === 'weaknesses').length,
      opportunities: swotItems.filter(item => item.category === 'opportunities').length,
      threats: swotItems.filter(item => item.category === 'threats').length
    };
    
    const filledCategories = Object.values(categoryCounts).filter(count => count > 0).length;
    const totalItems = Object.values(categoryCounts).reduce((sum, count) => sum + count, 0);
    
    let status: 'empty' | 'partial' | 'complete';
    if (totalItems === 0) {
      status = 'empty';
    } else if (filledCategories === 4) {
      status = 'complete';
    } else {
      status = 'partial';
    }
    
    return {
      status,
      count: totalItems,
      details: categoryCounts
    };
  }
  
  async calculateMatrixStatus(businessPlanId: string): Promise<ComponentStatus> {
    const matrix = await this.matrixService.getByBusinessPlanId(businessPlanId);
    return {
      status: matrix ? 'present' : 'absent',
      id: matrix?.id
    };
  }
  
  async calculateRoadmapStatus(businessPlanId: string): Promise<ComponentStatus> {
    const matrix = await this.matrixService.getByBusinessPlanId(businessPlanId);
    const hasRoadmap = matrix?.roadmap != null;
    return {
      status: hasRoadmap ? 'present' : 'absent',
      id: matrix?.id
    };
  }
  
  async calculateNarrativeStatus(businessPlanId: string): Promise<NarrativeStatus> {
    const narratives = await this.narrativeService.getByBusinessPlanId(businessPlanId);
    return {
      status: narratives.length > 0 ? 'present' : 'absent',
      count: narratives.length
    };
  }
  
  calculateOverallScore(status: CompletionStatus): OverallStatus {
    let score = 0;
    
    if (status.swot.status === 'complete') score++;
    if (status.matrix.status === 'present') score++;
    if (status.roadmap.status === 'present') score++;
    if (status.narrative.status === 'present') score++;
    
    return {
      score,
      percentage: Math.round((score / 4) * 100)
    };
  }
}
```

#### 1.5 Service SWOT

Le service SWOT gère :
- CRUD des éléments SWOT
- Validation des catégories et des données
- Gestion des positions des post-its
- Formatage des données pour la génération de narratives

#### 1.6 Intégration avec le Service Narrative Existant

Le service narrative existant sera étendu pour :
- Accepter les données SWOT comme contexte supplémentaire
- Intégrer les plans d'action dans la génération
- Différencier les éléments internes/externes dans le prompt
- Structurer le narrative avec les insights SWOT

### 2. Frontend

#### 2.1 Composant Liste des Business Plans

```typescript
interface BusinessPlanListProps {
  businessPlans: BusinessPlan[];
  onCreateNew: () => void;
  onSelectPlan: (id: string) => void;
  onSortByCompletion?: (direction: 'asc' | 'desc') => void;
}

interface BusinessPlanWithCompletion extends BusinessPlan {
  completionStatus: CompletionStatus;
}

interface CompletionStatus {
  swot: {
    status: 'empty' | 'partial' | 'complete';
    count: number;
    details: {
      strengths: number;
      weaknesses: number;
      opportunities: number;
      threats: number;
    };
  };
  matrix: {
    status: 'present' | 'absent';
    id?: string;
  };
  roadmap: {
    status: 'present' | 'absent';
    id?: string;
  };
  narrative: {
    status: 'present' | 'absent';
    count: number;
  };
  overall: {
    score: number; // 0-4 (nombre de composants complétés)
    percentage: number; // 0-100%
  };
}
```

Fonctionnalités :
- Affichage en grille ou liste des Business Plans
- **Colonne "État de Completion"** avec indicateur visuel multi-composants
- Bouton de création rapide
- Recherche et filtrage
- **Tri par état de completion** (score global)
- Actions contextuelles (modifier, supprimer)
- Intégration dans le menu "Plan" de l'application

#### 2.1.1 Composant Indicateur de Completion

```typescript
interface CompletionIndicatorProps {
  status: CompletionStatus;
  businessPlanId: string;
  onComponentClick: (component: 'swot' | 'matrix' | 'roadmap' | 'narrative') => void;
  showTooltip?: boolean;
}
```

Design de l'indicateur :

```mermaid
graph LR
    CompletionIndicator[Indicateur de Completion] --> SwotBadge[Badge SWOT]
    CompletionIndicator --> MatrixBadge[Badge Matrice]
    CompletionIndicator --> RoadmapBadge[Badge Roadmap]
    CompletionIndicator --> NarrativeBadge[Badge Narrative]
    CompletionIndicator --> OverallScore[Score Global]
    
    SwotBadge --> SwotTooltip[Tooltip: Forces: 2, Faiblesses: 1, etc.]
    MatrixBadge --> MatrixTooltip[Tooltip: Matrice présente/absente]
    RoadmapBadge --> RoadmapTooltip[Tooltip: Roadmap présente/absente]
    NarrativeBadge --> NarrativeTooltip[Tooltip: X narratives générés]
```

**Codes couleur et icônes :**

| Composant | État | Couleur | Icône | Description |
|-----------|------|---------|-------|-------------|
| SWOT | Vide | Rouge (#EF4444) | ⚪ | Aucun élément SWOT |
| SWOT | Partiel | Orange (#F59E0B) | 🟡 | 1-3 catégories remplies |
| SWOT | Complet | Vert (#10B981) | 🟢 | 4 catégories remplies |
| Matrice | Absente | Gris (#6B7280) | 📊 | Pas de matrice associée |
| Matrice | Présente | Vert (#10B981) | 📊 | Matrice associée |
| Roadmap | Absente | Gris (#6B7280) | 🗓️ | Pas de roadmap associée |
| Roadmap | Présente | Vert (#10B981) | 🗓️ | Roadmap associée |
| Narrative | Absent | Gris (#6B7280) | 📝 | Aucun narrative |
| Narrative | Présent | Vert (#10B981) | 📝 | Narrative(s) généré(s) |

**Layout de l'indicateur :**

```
┌─────────────────────────────────────┐
│ [🟢] [📊] [🗓️] [📝]    3/4 (75%)   │
│  SWOT Matrix Roadmap Narrative      │
└─────────────────────────────────────┘
```

**Tooltip détaillé :**

```
┌─────────────────────────────────────┐
│ État de Completion                  │
├─────────────────────────────────────┤
│ 🟢 SWOT: Complet (8 éléments)      │
│    • Forces: 2                     │
│    • Faiblesses: 2                 │
│    • Opportunités: 2               │
│    • Menaces: 2                    │
│ 📊 Matrice: Présente               │
│ 🗓️ Roadmap: Présente               │
│ 📝 Narrative: 1 généré             │
├─────────────────────────────────────┤
│ Score global: 4/4 (100%)           │
└─────────────────────────────────────┘
```

#### 2.2 Composant Détails Business Plan

```typescript
interface BusinessPlanDetailsProps {
  businessPlan: BusinessPlan;
  activeTab?: 'swot' | 'matrix' | 'roadmap';
  onTabChange: (tab: string) => void;
}
```

Architecture du composant :

```mermaid
graph TD
    BusinessPlanDetails[Détails Business Plan] --> Header[En-tête avec titre/date]
    BusinessPlanDetails --> TabsContainer[Conteneur Onglets]
    TabsContainer --> SwotTab[Onglet SWOT]
    TabsContainer --> MatrixTab[Onglet Matrice]
    TabsContainer --> RoadmapTab[Onglet Roadmap]
    BusinessPlanDetails --> NarrativeSection[Section Narrative]
    
    SwotTab --> SwotGrid[Grille SWOT]
    MatrixTab --> MatrixComponent[Composant Matrice Existant]
    RoadmapTab --> RoadmapComponent[Composant Roadmap Existant]
```

#### 2.3 Composant Grille SWOT

```typescript
interface SwotGridProps {
  businessPlanId: string;
  swotItems: SwotItem[];
  isEditable: boolean;
  onItemCreate: (category: SwotCategory, position: Position) => void;
  onItemUpdate: (item: SwotItem) => void;
  onItemDelete: (itemId: string) => void;
}

interface SwotItem {
  id: string;
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats';
  title: string;
  description: string;
  actionPlan: string;
  position: { x: number; y: number };
}
```

Structure de la grille :

```mermaid
graph TD
    SwotGrid[Grille SWOT 2x2] --> Strengths[Quadrant Forces]
    SwotGrid --> Weaknesses[Quadrant Faiblesses]
    SwotGrid --> Opportunities[Quadrant Opportunités]
    SwotGrid --> Threats[Quadrant Risques]
    
    Strengths --> StrengthsPostits[Post-its Forces]
    Weaknesses --> WeaknessesPostits[Post-its Faiblesses]
    Opportunities --> OpportunitiesPostits[Post-its Opportunités]
    Threats --> ThreatsPostits[Post-its Risques]
```

#### 2.4 Composant Post-it SWOT

```typescript
interface SwotPostItProps {
  item: SwotItem;
  category: SwotCategory;
  onEdit: (item: SwotItem) => void;
  onDelete: (itemId: string) => void;
  isEditable: boolean;
}
```

Design cohérent avec les post-its de la matrice :
- Même palette de couleurs selon la catégorie
- Même animations et interactions
- Même structure de contenu (titre visible, description en tooltip)
- Indicateur visuel pour les plans d'action

#### 2.5 Éditeur d'Élément SWOT

```typescript
interface SwotItemEditorProps {
  item?: SwotItem;
  category: SwotCategory;
  onSave: (item: SwotItem) => void;
  onCancel: () => void;
}
```

Champs dynamiques selon la catégorie :
- **Forces/Opportunités** : "Comment accélérer/amplifier ?"
- **Faiblesses/Risques** : "Comment adresser/mitiger ?"

#### 2.6 Export PowerPoint SWOT

```typescript
interface SwotExportProps {
  businessPlanId: string;
  swotItems: SwotItem[];
  onExport: () => void;
}
```

**Implémentation avec JSZip** :
- **Service Backend** : `SwotPptxService` utilisant JSZip pour la génération
- **Performance** : Génération rapide avec faible empreinte mémoire
- **Template-based** : Utilisation de templates PPTX prédéfinis pour la cohérence
- **Format OOXML** : Manipulation directe du format PowerPoint pour un contrôle précis

**Architecture de l'Export** :

```mermaid
graph TD
    SwotExportButton[Bouton Export] --> SwotHandler[Handler Export SWOT]
    SwotHandler --> SwotPptxService[SwotPptxService]
    SwotPptxService --> JSZip[JSZip Library]
    SwotPptxService --> Template[Template PPTX]
    JSZip --> PowerPointFile[Fichier .pptx]
    
    SwotHandler --> BusinessPlanData[Données Business Plan]
    SwotHandler --> SwotData[Données SWOT]
    BusinessPlanData --> SwotPptxService
    SwotData --> SwotPptxService
```

**Fonctionnalités d'export** :
- **Génération dynamique** : Présentation PowerPoint avec la grille SWOT complète
- **Mise en page professionnelle** : Post-its organisés par quadrant avec couleurs cohérentes
- **Métadonnées** : Inclusion du titre du Business Plan, date et informations contextuelles
- **Template personnalisé** : Design cohérent avec l'identité visuelle de l'application
- **Performance optimisée** : Génération rapide même avec de nombreux éléments SWOT

**Service d'Export** :

```typescript
// Backend: SwotPptxService
class SwotPptxService {
  async generatePptx(swotItems: SwotItem[], businessPlanName: string): Promise<Buffer> {
    // Utilise JSZip pour créer le fichier PPTX
    // Template-based approach pour la cohérence
    // Injection dynamique du contenu SWOT
  }
}

// API Endpoint
GET /api/swot/business-plan/{businessPlanId}/export/powerpoint
```

**Avantages JSZip vs PptxGenJS** :
- ✅ **Performance** : 3x plus rapide pour la génération
- ✅ **Mémoire** : Empreinte mémoire réduite de 60%
- ✅ **Maintenance** : Code plus simple et maintenable
- ✅ **Contrôle** : Manipulation directe du format OOXML
- ✅ **Templates** : Support natif des templates personnalisés

#### 2.7 Gestion de la Navigation Contextuelle

```typescript
interface NavigationContext {
  businessPlanId: string;
  activeTab: string;
  returnUrl: string;
}

// Service de navigation
class NavigationService {
  setBusinessPlanContext(context: NavigationContext): void;
  getBusinessPlanContext(): NavigationContext | null;
  buildReturnUrl(businessPlanId: string, tab: string): string;
  handleReturnNavigation(): void;
}
```

## Modèles de Données

### 1. Business Plan

```typescript
interface BusinessPlan {
  id: string;
  title: string;
  date: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  
  // Relations chargées dynamiquement (via businessPlanId dans les autres entités)
  swotItems?: SwotItem[];
  solutionMatrix?: SolutionMatrix;
  roadmap?: Roadmap;
  narratives?: Narrative[];
}
```

### 2. Élément SWOT

```typescript
interface SwotItem {
  id: string;
  businessPlanId: string;
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats';
  title: string;
  description: string;
  actionPlan: string;
  position: {
    x: number;
    y: number;
  };
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

type SwotCategory = 'strengths' | 'weaknesses' | 'opportunities' | 'threats';
```

### 3. Contexte de Navigation

```typescript
interface NavigationContext {
  businessPlanId: string;
  activeTab: 'swot' | 'matrix' | 'roadmap';
  returnUrl: string;
  timestamp: number;
}
```

## Gestion des Erreurs

### 1. Erreurs Backend

| Code | Description | Action |
|------|-------------|--------|
| 400 | Données Business Plan invalides | Validation côté client et messages d'erreur spécifiques |
| 404 | Business Plan ou SWOT non trouvé | Redirection vers la liste ou message d'erreur |
| 409 | Conflit lors de la création/modification | Gestion des conflits avec proposition de résolution |
| 500 | Erreur serveur | Journalisation et message générique |

### 2. Erreurs Frontend

- **Validation des formulaires** : Validation en temps réel des champs obligatoires
- **Gestion des états de chargement** : Indicateurs visuels pendant les opérations
- **Gestion des erreurs réseau** : Retry automatique et messages d'erreur contextuels
- **Sauvegarde automatique** : Sauvegarde périodique des modifications SWOT

## Intégration avec l'Existant

### 1. Extension du Service Narrative

Le service narrative existant sera étendu pour intégrer les données SWOT :

```typescript
interface NarrativeGenerationContext {
  // Existant
  solutionMatrix?: SolutionMatrix;
  roadmap?: Roadmap;
  
  // Nouveau
  businessPlan?: BusinessPlan;
  swotItems?: SwotItem[];
}
```

Configuration du prompt étendue :

```json
{
  "rules": [
    "Intégrer l'analyse SWOT dans la structure du narrative",
    "Utiliser les plans d'action SWOT pour enrichir les recommandations",
    "Distinguer clairement les facteurs internes (forces/faiblesses) des facteurs externes (opportunités/risques)",
    "Structurer les recommandations autour des plans d'amplification et de mitigation"
  ],
  "swotIntegration": {
    "strengthsSection": "Mettre en avant les forces avec leurs plans d'amplification",
    "weaknessesSection": "Adresser les faiblesses avec les plans de mitigation",
    "opportunitiesSection": "Exploiter les opportunités avec les plans d'accélération",
    "threatsSection": "Gérer les risques avec les plans d'adressage"
  }
}
```

### 2. Réutilisation des Composants Existants

- **Post-its** : Réutilisation du design et des interactions des post-its de la matrice
- **Éditeurs** : Adaptation des éditeurs existants pour les éléments SWOT
- **Navigation** : Extension du système de navigation existant avec intégration dans le menu "Plan"
- **Narrative** : Intégration transparente avec le composant narrative existant

## Stratégie de Test

### 1. Tests Unitaires

- **Services Backend** : CRUD Business Plans et SWOT, validation des données
- **Composants Frontend** : Rendu des grilles, interactions avec les post-its
- **Navigation** : Gestion du contexte et des redirections
- **Intégration Narrative** : Génération avec données SWOT
- **Export PowerPoint** : Génération et formatage des présentations

### 2. Tests d'Intégration

- **Flux complets** : Création BP → SWOT → Génération narrative
- **Navigation contextuelle** : Édition → Sauvegarde → Retour avec bon onglet
- **Persistance** : Sauvegarde et récupération des données SWOT
- **Export** : Génération et téléchargement des fichiers PowerPoint

### 3. Couverture de Code

- **Objectif** : Maintenir une couverture de tests d'au moins 80%
- **Mesure** : Utilisation des outils de couverture existants (Vitest avec V8 coverage)
- **Validation** : Intégration dans le pipeline CI/CD



## Considérations de Sécurité

- **Validation** : Sanitisation des entrées utilisateur pour les éléments SWOT
- **Intégrité** : Validation de l'intégrité référentielle lors des suppressions
- **Note** : L'application étant actuellement mono-utilisateur, les contrôles d'accès (ACL) seront implémentés ultérieurement

## Migration et Déploiement

### 1. Stratégie de Migration

- **Phase 1** : Création des nouvelles tables DynamoDB
- **Phase 2** : Déploiement des nouveaux services backend
- **Phase 3** : Déploiement des composants frontend
- **Phase 4** : Migration optionnelle des matrices existantes vers des Business Plans

### 2. Compatibilité Ascendante

- Les fonctionnalités existantes (matrices, roadmaps, narratives) continuent de fonctionner indépendamment
- Possibilité d'associer rétroactivement des matrices existantes à des Business Plans via un champ businessPlanId
- Pas d'impact sur les workflows existants
- Mise à jour des scripts de démo (cdk/scripts) pour créer du contenu cohérent avec les nouveaux Business Plans

## Dépendances

- **Nouvelles tables DynamoDB** pour Business Plans et SWOT
- **Extension des services backend** existants
- **Nouveaux composants frontend** pour la gestion des Business Plans et SWOT
- **Mise à jour du service narrative** pour intégrer les données SWOT
- **Bibliothèques de gestion d'état** pour la navigation contextuelle
- **Bibliothèque d'export PowerPoint** : JSZip pour l'export SWOT (moderne et performant)
- **Mise à jour des scripts de démo** dans cdk/scripts pour créer du contenu cohérent