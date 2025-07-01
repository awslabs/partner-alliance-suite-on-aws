# Composants Roadmap

Ce dossier contient les composants Svelte pour la fonctionnalité roadmap des matrices de solutions.

## Composants

### RoadmapGrid.svelte
Composant de visualisation de la roadmap en mode lecture seule.

**Props:**
- `roadmap: RoadmapConfig` - Configuration de la roadmap à afficher
- `readonly: boolean = false` - Mode lecture seule

**Fonctionnalités:**
- Affichage en timeline avec colonnes par trimestre
- Regroupement des trimestres par année
- Visualisation des activités comme bandeaux colorés avec forme pointue
- Milestones affichés comme étoiles dorées
- Tooltips informatifs au survol
- Responsive design avec scroll horizontal

### RoadmapEditor.svelte
Composant d'édition complète de la roadmap.

**Props:**
- `roadmap: RoadmapConfig` - Configuration de la roadmap à éditer
- `matrixId: string` - ID de la matrice parente
- `onSave: (updatedRoadmap: any) => Promise<void>` - Callback de sauvegarde
- `onCancel: () => void` - Callback d'annulation

**Fonctionnalités:**
- Modification de la période (trimestres)
- Gestion des chantiers (ajout, suppression, modification)
- Gestion des activités (nom, dates de début/fin)
- Gestion des milestones (nom, date, métrique)
- Validation des données
- Sauvegarde avec gestion d'erreurs

## Types utilisés

```typescript
interface RoadmapConfig {
  startQuarter: string;    // "Q1 2026"
  endQuarter: string;      // "Q4 2027"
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

## Utilisation

### Affichage d'une roadmap
```svelte
<script>
  import { RoadmapGrid } from '$lib/components/roadmap';
  
  export let roadmap;
</script>

<RoadmapGrid {roadmap} readonly={true} />
```

### Édition d'une roadmap
```svelte
<script>
  import { RoadmapEditor } from '$lib/components/roadmap';
  
  export let roadmap;
  export let matrixId;
  
  const handleSave = async (updatedRoadmap) => {
    // Logique de sauvegarde
  };
  
  const handleCancel = () => {
    // Logique d'annulation
  };
</script>

<RoadmapEditor 
  {roadmap} 
  {matrixId}
  onSave={handleSave}
  onCancel={handleCancel}
/>
```

## Styles et design

Les composants utilisent exclusivement :
- **Tailwind CSS** pour les styles utilitaires
- **DaisyUI** pour les composants d'interface
- Pas de CSS personnalisé

### Classes principales utilisées
- `card`, `card-body`, `card-title` - Structure des cartes
- `btn`, `btn-primary`, `btn-outline` - Boutons
- `input`, `select`, `form-control` - Formulaires
- `alert`, `loading` - États et notifications
- `badge` - Étiquettes de statut

### Couleurs par défaut des chantiers
- BUILD: `#3B82F6` (Bleu)
- SALE: `#10B981` (Vert)
- SCALE: `#8B5CF6` (Violet)
- APN: `#F59E0B` (Orange)

## Fonctionnalités avancées

### Calcul des positions
Les composants calculent automatiquement :
- Position des activités dans la timeline
- Largeur des activités selon les dates
- Position précise des milestones
- Regroupement des trimestres par année

### Interactions
- Édition inline des noms de chantiers
- Sélecteur de couleur pour les chantiers
- Ajout/suppression dynamique d'éléments
- Validation en temps réel

### Responsive design
- Scroll horizontal pour les grandes roadmaps
- Adaptation mobile avec colonnes réduites
- Tooltips adaptatifs selon l'espace disponible

## Dépendances

- Svelte 4+
- Tailwind CSS 3+
- DaisyUI 3+
- Types TypeScript depuis `$lib/types/solution-matrix`
- Service API depuis `$lib/services/solution-matrix.service`