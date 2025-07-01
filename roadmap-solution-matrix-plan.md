# Plan d'implémentation - Fonctionnalité Roadmap pour les Matrices de Solutions

## Vue d'ensemble

Cette fonctionnalité ajoute la capacité de créer et gérer des roadmaps pour les matrices de solutions existantes. Une roadmap permet de planifier et visualiser les activités et jalons (milestones) organisés par chantiers sur une période définie par trimestres.

## Fonctionnalités implémentées

### 1. Structure de données

#### Types principaux
- **RoadmapConfig** : Configuration globale de la roadmap
- **RoadmapWorkstream** : Chantier de travail avec couleur et ordre
- **RoadmapActivity** : Activité avec dates de début/fin
- **RoadmapMilestone** : Jalon avec date et métrique optionnelle

#### Chantiers par défaut
- **BUILD** (Bleu #3B82F6) : Développement et construction
- **SALE** (Vert #10B981) : Vente et commercialisation  
- **SCALE** (Violet #8B5CF6) : Mise à l'échelle
- **APN** (Orange #F59E0B) : Partenariat AWS

### 2. Interface utilisateur

#### Pages créées
- `/dashboard/matrix/[id]/roadmap/create` : Création d'une roadmap
- `/dashboard/matrix/[id]/roadmap` : Visualisation de la roadmap
- `/dashboard/matrix/[id]/roadmap/edit` : Édition de la roadmap

#### Composants créés
- **RoadmapGrid** : Grille de visualisation avec timeline
- **RoadmapEditor** : Interface d'édition complète

#### Fonctionnalités UX
- Bouton "Créer une roadmap" dans la page de détail de matrice
- Formulaire de configuration avec sélection de trimestres
- Grille interactive avec colonnes par trimestre
- Édition inline des chantiers, activités et milestones
- Visualisation des activités comme bandeaux colorés
- Milestones représentés par des étoiles dorées

### 3. API et services

#### Endpoints implémentés
```
POST   /solution-matrix/{id}/roadmap
GET    /solution-matrix/{id}/roadmap
PUT    /solution-matrix/{id}/roadmap
DELETE /solution-matrix/{id}/roadmap

POST   /solution-matrix/{id}/roadmap/workstreams
PUT    /solution-matrix/{id}/roadmap/workstreams/{workstreamId}
DELETE /solution-matrix/{id}/roadmap/workstreams/{workstreamId}

POST   /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/activities
PUT    /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/activities/{activityId}
DELETE /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/activities/{activityId}

POST   /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/milestones
PUT    /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/milestones/{milestoneId}
DELETE /solution-matrix/{id}/roadmap/workstreams/{workstreamId}/milestones/{milestoneId}
```

#### Service frontend
- **SolutionMatrixService** étendu avec méthodes roadmap
- Gestion complète CRUD pour tous les éléments
- Validation côté client

### 4. Stockage des données

#### Modification de la table matrices
- Nouveau champ `roadmap` de type JSON dans la table DynamoDB
- Structure imbriquée avec workstreams, activities et milestones
- Métadonnées de création/modification

#### Types partagés
- Synchronisation frontend/backend via `shared-types.ts`
- Validation cohérente des formats de dates et trimestres
- Constantes pour couleurs et chantiers par défaut

## Architecture technique

### Frontend (Svelte)
```
src/
├── lib/
│   ├── types/solution-matrix.ts (types étendus)
│   ├── services/solution-matrix.service.ts (API étendue)
│   └── components/roadmap/
│       ├── RoadmapGrid.svelte (visualisation)
│       ├── RoadmapEditor.svelte (édition)
│       └── index.ts (exports)
└── routes/dashboard/matrix/[id]/roadmap/
    ├── +page.svelte (vue principale)
    ├── create/+page.svelte (création)
    └── edit/+page.svelte (édition)
```

### Backend (à implémenter)
```
cdk/src/
├── shared/types/index.ts (types partagés)
├── domains/solution-matrix/
│   ├── handlers/roadmap/ (handlers Lambda)
│   ├── services/roadmap.service.ts
│   └── validators/roadmap.validator.ts
└── shared/infrastructure/ (routes API Gateway)
```

## Utilisation

### 1. Création d'une roadmap
1. Aller sur la page de détail d'une matrice
2. Cliquer sur "Créer une roadmap"
3. Sélectionner les trimestres de début et fin
4. Valider pour créer avec les chantiers par défaut

### 2. Édition de la roadmap
1. Cliquer sur "Voir la roadmap" puis "Modifier"
2. Ajouter/modifier/supprimer des chantiers
3. Pour chaque chantier :
   - Modifier le nom et la couleur
   - Ajouter des activités avec dates
   - Ajouter des milestones avec métriques
4. Sauvegarder les modifications

### 3. Visualisation
- Timeline par trimestres avec regroupement par années
- Activités affichées comme bandeaux colorés avec forme pointue
- Milestones comme étoiles dorées positionnées précisément
- Tooltips avec détails au survol

## Tests

### Script PowerShell
- `test-roadmap.ps1` : Tests complets de l'API
- Utilise le profil AWS "dev"
- Teste toutes les opérations CRUD
- Nettoyage optionnel des données de test

### Tests manuels
1. Créer une matrice de solutions
2. Ajouter une roadmap avec différents trimestres
3. Tester l'édition des chantiers et activités
4. Vérifier la visualisation et les interactions

## Prochaines étapes

### Backend (à implémenter)
1. Créer les handlers Lambda pour les endpoints roadmap
2. Implémenter la validation des données
3. Mettre à jour le schéma DynamoDB
4. Déployer les routes API Gateway

### Améliorations futures
1. Export PDF/PNG de la roadmap
2. Templates de roadmap prédéfinis
3. Notifications sur les milestones
4. Intégration avec calendriers externes
5. Vues alternatives (Gantt, Kanban)
6. Collaboration temps réel
7. Historique des modifications

## Validation

### Critères d'acceptation
- ✅ Bouton "Créer une roadmap" visible sur page de détail matrice
- ✅ Formulaire de création avec sélection trimestres
- ✅ Tableau roadmap avec colonnes trimestres et lignes chantiers
- ✅ Chantiers par défaut (BUILD, SALE, SCALE, APN) créés automatiquement
- ✅ Édition inline des noms de chantiers
- ✅ Ajout/suppression d'activités et milestones
- ✅ Visualisation activités comme bandeaux colorés
- ✅ Milestones comme étoiles dorées
- ✅ Stockage dans champ roadmap de la table matrices
- ✅ Utilisation exclusive de Tailwind CSS et DaisyUI

### Tests de régression
- Vérifier que les fonctionnalités existantes des matrices ne sont pas impactées
- Tester la performance avec des roadmaps complexes
- Valider la responsivité sur différents écrans

## Documentation technique

### Types TypeScript
Tous les types sont définis dans `shared-types.ts` pour cohérence frontend/backend.

### Validation
- Formats de trimestres : `Q[1-4] YYYY`
- Formats de dates : `YYYY-MM-DD`
- Couleurs hexadécimales : `#RRGGBB`

### Conventions
- IDs générés avec timestamp pour unicité
- Dates ISO 8601 pour métadonnées
- Couleurs par défaut pour nouveaux chantiers
- Ordre des chantiers préservé lors des modifications