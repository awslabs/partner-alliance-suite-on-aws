# Plan Détaillé : Matrice de Solutions pour la Roadmap

## 1. Architecture Générale

```mermaid
graph TB
    subgraph "Frontend - SvelteKit"
        A[Page Roadmap] --> B[Composant MatrixEditor]
        B --> C[Composant MatrixCell]
        B --> D[Composant HeaderEditor]
        C --> E[Modal CellContentEditor]
        E --> F[LinkSelector]
        E --> G[CustomContentEditor]
    end
    
    subgraph "Backend - AWS"
        H[API Gateway] --> I[Lambda SolutionMatrix]
        I --> J[DynamoDB SolutionMatrix]
        I --> K[DynamoDB CustomerReferences]
        I --> L[DynamoDB PackagedOfferings]
    end
    
    A --> H
    E --> H
```

## 2. Structure de Données Mise à Jour (Approche Hybride)

### 2.1 Table DynamoDB : SolutionMatrix

```typescript
interface SolutionMatrix {
  id: string;                    // UUID de la version de matrice
  version: number;               // Numéro de version (1, 2, 3...)
  name: string;                  // Nom de la version (ex: "Q1 2024")
  description?: string;          // Description optionnelle
  verticals: string[];           // ["Luxe", "Finance", "Secteur Public"]
  horizontals: string[];         // ["Data", "IA", "SAP", "Mobile"]
  cells: MatrixCell[][];         // Matrice 2D des cellules
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  status: 'draft' | 'published' | 'archived';
}

interface MatrixCell {
  verticalIndex: number;         // Index dans le tableau verticals
  horizontalIndex: number;       // Index dans le tableau horizontals
  content: CellContent;          // Contenu hybride de la cellule
}

interface CellContent {
  // Contenu personnalisé
  customText?: string;           // Texte libre saisi par l'utilisateur
  customNote?: string;          // Note/commentaire additionnel
  
  // Liens vers entités existantes
  linkedReferences: LinkedEntity[];  // Références clients liées
  linkedOfferings: LinkedEntity[];   // Offres packagées liées
  
  // Métadonnées
  lastUpdated: string;
  updatedBy: string;
}

interface LinkedEntity {
  type: 'customer-reference' | 'packaged-offering';
  id: string;                   // ID de l'entité liée
  displayName?: string;         // Nom d'affichage optionnel (cache)
  addedAt: string;             // Date d'ajout du lien
  addedBy: string;             // Utilisateur qui a ajouté le lien
}
```

### 2.2 Clé de Partition DynamoDB
- **Partition Key**: `id` (UUID de la matrice)
- **Sort Key**: Pas nécessaire (une matrice = un document)
- **GSI**: `status-createdAt-index` pour lister par statut et date

## 3. Backend Implementation

### 3.1 Nouveau Domaine : `solution-matrix`

**Fichier**: `cdk/src/domains/solution-matrix/handler.ts`

```typescript
// Routes principales :
// GET /solution-matrix - Lister les matrices
// GET /solution-matrix/{id} - Obtenir une matrice
// POST /solution-matrix - Créer une nouvelle matrice
// PUT /solution-matrix/{id} - Mettre à jour une matrice
// DELETE /solution-matrix/{id} - Supprimer une matrice
// GET /solution-matrix/{id}/linked-data - Récupérer les données liées
// PUT /solution-matrix/{id}/cell/{vertical}/{horizontal} - Mettre à jour une cellule spécifique
```

### 3.2 Mise à jour CDK

**Fichiers à modifier**:
- `cdk/lib/database-stack.ts` : Ajouter la table SolutionMatrix
- `cdk/lib/api-stack.ts` : Ajouter les routes et la Lambda
- Nouveau handler dans `cdk/src/domains/solution-matrix/`

**Nouvelle table DynamoDB**:
```typescript
// Dans database-stack.ts
this.solutionMatrixTable = new dynamodb.Table(this, 'SolutionMatrixTable', {
  tableName: 'SolutionMatrix',
  partitionKey: {
    name: 'id',
    type: dynamodb.AttributeType.STRING,
  },
  billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
  encryption: dynamodb.TableEncryption.AWS_MANAGED,
  pointInTimeRecovery: true,
  removalPolicy: cdk.RemovalPolicy.RETAIN,
});

// Index secondaire global pour rechercher par statut
this.solutionMatrixTable.addGlobalSecondaryIndex({
  indexName: 'StatusIndex',
  partitionKey: {
    name: 'status',
    type: dynamodb.AttributeType.STRING,
  },
  sortKey: {
    name: 'createdAt',
    type: dynamodb.AttributeType.STRING,
  },
});
```

## 4. Frontend Implementation

### 4.1 Page Roadmap Mise à Jour

**Fichier**: `frontend/src/routes/dashboard/roadmap/+page.svelte`

```svelte
<script lang="ts">
  import MatrixVersionList from '$lib/components/roadmap/MatrixVersionList.svelte';
  import MatrixEditor from '$lib/components/roadmap/MatrixEditor.svelte';
  
  let selectedMatrixId: string | null = null;
  let isCreating = false;
  let matrices: SolutionMatrix[] = [];
</script>

<!-- Interface avec deux modes : -->
<!-- 1. Liste des versions de matrices -->
<!-- 2. Éditeur de matrice -->

{#if selectedMatrixId || isCreating}
  <MatrixEditor 
    matrixId={selectedMatrixId}
    onSave={handleMatrixSave}
    onCancel={handleCancel}
  />
{:else}
  <MatrixVersionList 
    {matrices}
    onEdit={handleEdit}
    onCreate={handleCreate}
    onDelete={handleDelete}
  />
{/if}
```

### 4.2 Composants Principaux

**1. MatrixVersionList.svelte**
- Liste des versions existantes avec aperçu
- Bouton "Nouvelle version"
- Actions : Éditer, Dupliquer, Supprimer, Publier

**2. MatrixEditor.svelte**
- Interface d'édition de la matrice
- Gestion des en-têtes (verticaux/horizontaux)
- Grille interactive des cellules
- Sauvegarde automatique et manuelle

**3. MatrixCell.svelte**
- Cellule individuelle avec contenu hybride
- Affichage compact du contenu mixte
- Indicateurs visuels (texte personnalisé vs liens)
- Clic pour ouvrir l'éditeur de contenu

**4. CellContentEditor.svelte** (Nouveau composant principal)
- Modal d'édition du contenu de cellule
- Onglets : "Contenu personnalisé" et "Liens"
- Éditeur de texte riche pour le contenu personnalisé
- Interface de gestion des liens

**5. LinkSelector.svelte**
- Sous-composant pour sélectionner des références/offres
- Recherche et filtrage avancés
- Prévisualisation des données
- Gestion des liens multiples

**6. CustomContentEditor.svelte**
- Éditeur de texte avec formatage basique
- Support pour les notes et commentaires
- Prévisualisation en temps réel

## 5. Expérience Utilisateur Détaillée

### 5.1 Flux Principal

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant R as Page Roadmap
    participant M as MatrixEditor
    participant C as CellContentEditor
    participant A as API
    
    U->>R: Clique "Nouvelle version"
    R->>M: Ouvre éditeur vide
    U->>M: Ajoute verticaux/horizontaux
    M->>M: Génère grille dynamique
    U->>M: Clique sur cellule
    M->>C: Ouvre éditeur de contenu
    U->>C: Saisit texte personnalisé
    U->>C: Ajoute liens vers références
    C->>A: Valide liens existants
    U->>C: Sauvegarde contenu cellule
    C->>M: Met à jour cellule
    U->>M: Clique "Sauvegarder matrice"
    M->>A: Sauvegarde matrice complète
```

### 5.2 Interface d'Édition de Cellule

**Contenu Hybride**:
- **Onglet "Contenu personnalisé"** :
  - Zone de texte principal (markdown supporté)
  - Champ note/commentaire optionnel
  - Prévisualisation en temps réel

- **Onglet "Liens"** :
  - Section "Références clients" avec recherche
  - Section "Offres packagées" avec recherche
  - Liste des liens existants avec actions (supprimer, réorganiser)

**Affichage dans la Cellule**:
- Texte personnalisé affiché en premier
- Badges pour les liens (ex: "2 réf. clients", "1 offre")
- Icônes distinctives pour chaque type de contenu
- Tooltip avec aperçu complet au survol

### 5.3 Gestion des En-têtes

**En-têtes Éditables**:
- Double-clic sur en-tête → Mode édition inline
- Boutons + pour ajouter colonnes/lignes
- Boutons - pour supprimer (avec confirmation si contenu existe)
- Drag & drop pour réorganiser (optionnel)

## 6. API Design Mise à Jour

### 6.1 Endpoints Solution Matrix

```typescript
// GET /solution-matrix
// Response: { matrices: SolutionMatrix[], pagination: PaginationInfo }

// GET /solution-matrix/{id}
// Response: { matrix: SolutionMatrix }

// POST /solution-matrix
// Body: CreateSolutionMatrixRequest
// Response: { matrix: SolutionMatrix }

// PUT /solution-matrix/{id}
// Body: UpdateSolutionMatrixRequest
// Response: { matrix: SolutionMatrix }

// PUT /solution-matrix/{id}/cell/{vertical}/{horizontal}
// Body: UpdateCellContentRequest
// Response: { cell: MatrixCell }

// GET /solution-matrix/{id}/linked-data
// Response: { 
//   customerReferences: CustomerReference[], 
//   packagedOfferings: PackagedOffering[] 
// }

// POST /solution-matrix/{id}/validate-links
// Body: { links: LinkedEntity[] }
// Response: { validLinks: LinkedEntity[], invalidLinks: string[] }
```

### 6.2 Types de Requêtes

```typescript
interface CreateSolutionMatrixRequest {
  name: string;
  description?: string;
  verticals: string[];
  horizontals: string[];
  status?: 'draft' | 'published';
}

interface UpdateSolutionMatrixRequest {
  name?: string;
  description?: string;
  verticals?: string[];
  horizontals?: string[];
  cells?: MatrixCell[][];
  status?: 'draft' | 'published' | 'archived';
}

interface UpdateCellContentRequest {
  customText?: string;
  customNote?: string;
  linkedReferences?: LinkedEntity[];
  linkedOfferings?: LinkedEntity[];
}
```

## 7. Validation et Sécurité

### 7.1 Validation Backend
- Limite sur le nombre de verticaux/horizontaux (max 20 chacun)
- Validation des IDs de liens (existence des entités)
- Validation des permissions utilisateur
- Sanitisation du contenu personnalisé (XSS prevention)
- Limite de taille pour le texte personnalisé (max 2000 caractères)

### 7.2 Validation Frontend
- Noms d'en-têtes non vides et uniques
- Limite sur le nombre de liens par cellule (max 10 de chaque type)
- Validation en temps réel des liens
- Confirmation avant suppression de contenu
- Sauvegarde automatique avec indicateur de statut

## 8. Performance et UX

### 8.1 Optimisations
- Lazy loading des données liées
- Debounce sur les sauvegardes automatiques (500ms)
- Cache des entités liées côté frontend
- Pagination pour les grandes matrices
- Compression des données de matrice

### 8.2 États de Chargement et Feedback
- Skeleton loading pour la grille
- Indicateurs de sauvegarde (auto/manuelle)
- Messages d'erreur contextuels
- Notifications toast pour les actions
- Indicateur de conflits de modification simultanée

### 8.3 Accessibilité
- Navigation au clavier dans la grille
- Lecteurs d'écran supportés
- Contrastes de couleurs respectés
- Focus management dans les modals

## 9. Gestion des États et Données

### 9.1 Store Svelte pour la Matrice
```typescript
// stores/solutionMatrix.ts
interface SolutionMatrixStore {
  currentMatrix: SolutionMatrix | null;
  linkedData: {
    customerReferences: Map<string, CustomerReference>;
    packagedOfferings: Map<string, PackagedOffering>;
  };
  isLoading: boolean;
  isDirty: boolean;
  lastSaved: string | null;
}
```

### 9.2 Synchronisation des Données
- Polling périodique pour détecter les modifications externes
- Merge intelligent des modifications concurrentes
- Historique des versions (optionnel pour v2)

## 10. Plan d'Implémentation Détaillé

### Phase 1 : Backend Foundation (Semaine 1)
1. **Jour 1-2** : Créer la table DynamoDB SolutionMatrix
2. **Jour 3-4** : Implémenter le handler Lambda de base (CRUD)
3. **Jour 5** : Ajouter les routes API Gateway et tests unitaires

### Phase 2 : Frontend Core (Semaine 2)
1. **Jour 1-2** : Composant MatrixEditor de base avec grille
2. **Jour 3-4** : Gestion des en-têtes éditables
3. **Jour 5** : Sauvegarde/chargement et états de base

### Phase 3 : Contenu Hybride (Semaine 3)
1. **Jour 1-2** : CellContentEditor avec onglets
2. **Jour 3** : CustomContentEditor avec markdown
3. **Jour 4-5** : LinkSelector et intégration API

### Phase 4 : Intégration et Optimisation (Semaine 4)
1. **Jour 1-2** : Cache et optimisations de performance
2. **Jour 3** : Validation et gestion d'erreurs
3. **Jour 4-5** : Tests end-to-end et polish UX

### Phase 5 : Polish et Documentation (Semaine 5)
1. **Jour 1-2** : Animations et transitions
2. **Jour 3** : Accessibilité et responsive design
3. **Jour 4-5** : Documentation utilisateur et technique

## 11. Considérations Techniques Avancées

### 11.1 Gestion des Conflits
- Timestamp de dernière modification par cellule
- Détection de modifications concurrentes
- Interface de résolution de conflits

### 11.2 Export/Import
- Export en Excel/CSV pour analyse
- Import depuis templates prédéfinis
- API d'export pour intégrations externes

### 11.3 Notifications et Collaboration
- Notifications en temps réel des modifications
- Commentaires sur les cellules (v2)
- Historique des modifications (v2)

## 12. Métriques et Analytics

### 12.1 Métriques d'Usage
- Nombre de matrices créées
- Cellules les plus utilisées
- Types de contenu préférés (texte vs liens)
- Temps passé en édition

### 12.2 Performance Monitoring
- Temps de chargement des matrices
- Taux d'erreur des sauvegardes
- Performance des requêtes de liens

---

## Questions pour Validation

1. **Structure de données** : La structure hybride avec `CellContent` vous convient-elle ?
2. **UX d'édition** : L'approche avec onglets dans le modal d'édition de cellule est-elle intuitive ?
3. **Performance** : Y a-t-il des contraintes de performance spécifiques à considérer ?
4. **Intégrations** : Faut-il prévoir des intégrations avec d'autres systèmes ?
5. **Permissions** : Y a-t-il des besoins de permissions granulaires (qui peut éditer quoi) ?

Ce plan mis à jour intègre l'approche hybride pour le contenu des cellules. Qu'en pensez-vous ?