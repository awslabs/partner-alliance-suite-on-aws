# Composants Roadmap

## Vue d'ensemble

Les composants Roadmap permettent de créer, visualiser et gérer des feuilles de route (roadmaps) dans l'application AWS Churros Machine, spécifiquement pour les matrices de solutions.

## Composants disponibles

### RoadmapView (RoadmapGrid)
Composant de visualisation de roadmap en mode lecture seule avec timeline interactive.

### RoadmapEditor  
Composant d'édition complète des roadmaps avec gestion des chantiers, activités et milestones.

## Fonctionnalités

- **Visualisation timeline** : Affichage chronologique par trimestres et années
- **Gestion des chantiers** : Création et modification des workstreams
- **Activités planifiées** : Définition d'activités avec dates de début/fin
- **Milestones** : Gestion de jalons avec métriques
- **Interface intuitive** : Édition inline et validation en temps réel
- **Responsive design** : Adaptation mobile avec scroll horizontal

## Utilisation

### RoadmapView (Lecture seule)

```svelte
<script>
  import { RoadmapView } from '$lib/components/roadmap';
  
  let roadmapData = {
    startQuarter: "Q1 2024",
    endQuarter: "Q4 2024",
    workstreams: [
      {
        id: "build-1",
        name: "BUILD",
        color: "#3B82F6",
        activities: [],
        milestones: [],
        order: 1
      }
    ]
  };
</script>

<RoadmapView roadmap={roadmapData} readonly={true} />
```

### RoadmapEditor (Édition)

```svelte
<script>
  import { RoadmapEditor } from '$lib/components/roadmap';
  
  const handleSave = async (updatedRoadmap) => {
    // Logique de sauvegarde
    console.log('Roadmap sauvegardée:', updatedRoadmap);
  };
  
  const handleCancel = () => {
    // Logique d'annulation
    console.log('Édition annulée');
  };
</script>

<RoadmapEditor 
  roadmap={roadmapData}
  matrixId="matrix-123"
  onSave={handleSave}
  onCancel={handleCancel}
/>
```

## Props

### RoadmapView

| Prop | Type | Défaut | Description |
|------|------|--------|--------------| 
| `roadmap` | `RoadmapConfig` | - | Configuration de la roadmap à afficher |
| `readonly` | `boolean` | `false` | Mode lecture seule |

### RoadmapEditor

| Prop | Type | Défaut | Description |
|------|------|--------|--------------| 
| `roadmap` | `RoadmapConfig` | - | Configuration de la roadmap à éditer |
| `matrixId` | `string` | - | ID de la matrice parente |
| `onSave` | `function` | - | Callback de sauvegarde |
| `onCancel` | `function` | - | Callback d'annulation |

## Événements

### RoadmapEditor

| Événement | Payload | Description |
|-----------|---------|-------------|
| `save` | `RoadmapConfig` | Émis lors de la sauvegarde |
| `cancel` | - | Émis lors de l'annulation |
| `workstream:add` | `RoadmapWorkstream` | Ajout d'un chantier |
| `workstream:update` | `RoadmapWorkstream` | Modification d'un chantier |
| `workstream:delete` | `{ id }` | Suppression d'un chantier |

## Types

```typescript
interface RoadmapConfig {
  startQuarter: string;    // "Q1 2024"
  endQuarter: string;      // "Q4 2024"
  workstreams: RoadmapWorkstream[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

interface RoadmapWorkstream {
  id: string;
  name: string;
  color: string;           // Couleur hexadécimale
  activities: RoadmapActivity[];
  milestones: RoadmapMilestone[];
  order: number;
}

interface RoadmapActivity {
  id: string;
  name: string;
  startDate: string;       // YYYY-MM-DD
  endDate: string;         // YYYY-MM-DD
  createdAt: string;
  createdBy: string;
}

interface RoadmapMilestone {
  id: string;
  name: string;
  date: string;            // YYYY-MM-DD
  metric?: string;
  createdAt: string;
  createdBy: string;
}
```

## Styles et Design

### Framework utilisé
- **Tailwind CSS** : Classes utilitaires
- **DaisyUI** : Composants d'interface
- **Pas de CSS personnalisé**

### Classes principales

- `.card`, `.card-body`, `.card-title` : Structure des cartes
- `.btn`, `.btn-primary`, `.btn-outline` : Boutons
- `.input`, `.select`, `.form-control` : Formulaires
- `.alert`, `.loading` : États et notifications
- `.badge` : Étiquettes de statut

### Couleurs par défaut des chantiers

```css
BUILD: #3B82F6 (Bleu)
SALE: #10B981 (Vert)  
SCALE: #8B5CF6 (Violet)
APN: #F59E0B (Orange)
```

## Fonctionnalités avancées

### Calcul automatique des positions

- Position des activités dans la timeline
- Largeur des activités selon les dates
- Position précise des milestones
- Regroupement des trimestres par année

### Interactions utilisateur

- **Édition inline** : Modification directe des noms de chantiers
- **Sélecteur de couleur** : Personnalisation des couleurs de chantiers
- **Ajout/suppression dynamique** : Gestion des éléments en temps réel
- **Validation en temps réel** : Vérification des données saisies

### Responsive design

- **Scroll horizontal** : Navigation dans les grandes roadmaps
- **Adaptation mobile** : Colonnes réduites pour petits écrans
- **Tooltips adaptatifs** : Affichage selon l'espace disponible

## Visualisation Timeline

### Structure de la timeline

```
Année 2024                    Année 2025
Q1    Q2    Q3    Q4         Q1    Q2    Q3    Q4
|-----|-----|-----|-----|    |-----|-----|-----|-----|
  [====== Activité 1 ======]
        ⭐ Milestone 1
                [== Activité 2 ==]
                              ⭐ Milestone 2
```

### Éléments visuels

- **Activités** : Bandeaux colorés avec forme pointue
- **Milestones** : Étoiles dorées avec tooltips
- **Chantiers** : Regroupement par couleur et nom
- **Trimestres** : Colonnes avec séparateurs visuels

## Accessibilité

- **Navigation au clavier** : Support complet
- **Lecteurs d'écran** : Labels ARIA descriptifs
- **Contrastes** : Couleurs respectant les standards
- **Focus visible** : Indication claire des éléments actifs
- **Tooltips accessibles** : Informations alternatives

## Exemples d'utilisation

### Roadmap simple

```svelte
<RoadmapView 
  roadmap={{
    startQuarter: "Q1 2024",
    endQuarter: "Q2 2024",
    workstreams: [
      {
        id: "build",
        name: "BUILD",
        color: "#3B82F6",
        activities: [
          {
            id: "dev-1",
            name: "Développement MVP",
            startDate: "2024-01-01",
            endDate: "2024-03-31"
          }
        ],
        milestones: [
          {
            id: "milestone-1",
            name: "Release MVP",
            date: "2024-03-31",
            metric: "100% features"
          }
        ],
        order: 1
      }
    ]
  }}
  readonly={true}
/>
```

### Roadmap avec édition

```svelte
<RoadmapEditor 
  roadmap={complexRoadmap}
  matrixId="matrix-456"
  onSave={async (roadmap) => {
    await SolutionMatrixService.updateRoadmap(matrixId, roadmap);
    notifications.success('Roadmap sauvegardée');
  }}
  onCancel={() => {
    goto(`/dashboard/matrix/${matrixId}`);
  }}
/>
```

## Intégration

### Avec les matrices de solutions

Les roadmaps sont directement liées aux matrices de solutions et permettent de planifier la mise en œuvre des solutions identifiées.

### Avec les services API

```typescript
// Création d'une roadmap
const roadmap = await SolutionMatrixService.createRoadmap(matrixId, config);

// Mise à jour d'une roadmap  
await SolutionMatrixService.updateRoadmap(matrixId, roadmap);

// Récupération d'une roadmap
const roadmap = await SolutionMatrixService.getRoadmap(matrixId);
```

## Performance

- **Calculs optimisés** : Positions calculées une seule fois
- **Rendu conditionnel** : Affichage uniquement des éléments visibles
- **Lazy loading** : Chargement différé des données complexes
- **Memoization** : Cache des calculs coûteux

## Notes de développement

- Les composants utilisent exclusivement Tailwind CSS et DaisyUI
- Validation des données côté client et serveur
- Gestion d'état locale avec réactivité Svelte
- Support de l'internationalisation pour les dates
- Intégration avec le système de notifications

## Dépendances

- **Svelte 4+** : Framework principal
- **Tailwind CSS 3+** : Styles utilitaires
- **DaisyUI 3+** : Composants d'interface
- **Types TypeScript** : Depuis `$lib/types/solution-matrix`
- **Service API** : Depuis `$lib/services/solution-matrix.service`

---

*Pour plus d'informations techniques, consultez la documentation de l'API et les tests unitaires.*