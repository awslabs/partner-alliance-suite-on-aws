# Document de Conception

## Aperçu

La fonctionnalité "Narrative de Solution Matrix" permet de générer, stocker, afficher et gérer des narratives (récits) associés aux matrices de solutions et aux CVPs (Customer Value Propositions). Cette fonctionnalité s'intègre à l'application existante et utilise Amazon Bedrock pour la génération de contenu basée sur l'IA. Le système permet également la gestion des versions, la modification manuelle et l'export au format DOCX.

## Architecture

L'architecture de cette fonctionnalité s'articule autour de plusieurs composants clés :

```mermaid
graph TD
    UI[Interface Utilisateur] --> API[API Backend]
    API --> DynamoDB[Table DynamoDB Narratives]
    API --> Bedrock[Service Amazon Bedrock]
    API --> PromptConfig[Fichier de Config Prompt dans Lambda]
    UI --> DocxExport[Service Export DOCX]
    
    subgraph "Frontend"
        UI
        DocxExport
    end
    
    subgraph "Backend"
        API
        DynamoDB
        Bedrock
        PromptConfig
    end
```

### Flux de données principal

```mermaid
sequenceDiagram
    participant User as Utilisateur
    participant UI as Interface Utilisateur
    participant API as API Backend
    participant DB as DynamoDB
    participant Bedrock as Amazon Bedrock
    
    User->>UI: Demande de génération de narrative
    UI->>API: POST /api/narratives/generate
    API->>API: Récupère données matrice et roadmap
    API->>Bedrock: Envoie prompt avec contexte
    Bedrock->>API: Retourne narrative généré
    API->>DB: Stocke le narrative avec version
    API->>UI: Retourne le narrative généré
    UI->>User: Affiche le narrative
    
    User->>UI: Modifie le narrative
    UI->>API: PUT /api/narratives/{id}
    API->>DB: Stocke nouvelle version
    API->>UI: Confirme mise à jour
    UI->>User: Affiche version mise à jour
    
    User->>UI: Demande export DOCX
    UI->>UI: Convertit Markdown en DOCX
    UI->>User: Télécharge fichier DOCX
```

## Composants et Interfaces

### 1. Backend

#### 1.1 Table DynamoDB pour les Narratives

La table DynamoDB "Narratives" stockera les narratives et leurs métadonnées :

| Attribut | Type | Description |
|----------|------|-------------|
| id | String | Identifiant unique du narrative (clé primaire) |
| version | Number | Numéro de version du narrative (clé de tri) |
| solutionMatrixId | String | ID de la matrice de solutions associée (optionnel) |
| cvpId | String | ID du CVP associé (optionnel) |
| content | String | Contenu du narrative au format Markdown |
| createdAt | Timestamp | Date de création |
| updatedAt | Timestamp | Date de dernière modification |
| createdBy | String | Identifiant de l'utilisateur créateur |
| isGenerated | Boolean | Indique si le narrative a été généré par IA ou modifié manuellement |

#### 1.2 API REST

L'API exposera les endpoints suivants :

```
GET /api/narratives/solution-matrix/{solutionMatrixId} - Récupère toutes les versions de narrative pour une matrice de solutions
GET /api/narratives/cvp/{cvpId} - Récupère toutes les versions de narrative pour un CVP
GET /api/narratives/{id}/{version} - Récupère une version spécifique d'un narrative
POST /api/narratives/generate - Génère un nouveau narrative (pour matrice de solutions ou CVP)
PUT /api/narratives/{id} - Met à jour un narrative existant
DELETE /api/narratives/{id} - Supprime toutes les versions d'un narrative
```

#### 1.3 Service de Génération avec Amazon Bedrock

Le service de génération sera responsable de :
- Récupérer les données de la matrice de solutions ou du CVP et de la roadmap
- Charger les règles de narration depuis le fichier de configuration
- Construire le prompt pour Amazon Bedrock
- Traiter la réponse et formater le narrative en Markdown

#### 1.4 Configuration des Règles de Narration

Les règles de narration seront stockées dans un fichier texte directement dans la Lambda, ce qui permettra de modifier le prompt sans avoir à modifier le code, avec la structure suivante :

```json
{
  "rules": [
    "Générer le document en anglais professionnel, humble et basé sur des données",
    "Utiliser un ton professionnel et concis",
    "Structurer le narrative avec une introduction (executive summary), un développement et une conclusion",
    "Mettre en évidence les points forts de la solution",
    "Inclure des références aux données pertinentes (offres packagées, références clients, etc.)",
    "Inclure des références aux éléments clés de la roadmap",
    "La conclusion doit renvoyer à l'executive summary sous forme d'une demande en référençant les jalons de la roadmap"
  ],
  "maxLength": 3500,
  "format": "markdown",
  "structure": {
    "sections": [
      {"name": "Introduction (Executive Summary)", "required": true},
      {"name": "Contexte", "required": true},
      {"name": "Solution Proposée", "required": true},
      {"name": "Bénéfices", "required": true},
      {"name": "Données de Support", "required": true},
      {"name": "Roadmap", "required": true},
      {"name": "Conclusion", "required": true}
    ]
  }
}
```

### 2. Frontend

#### 2.1 Composant de Bloc Narrative

Un composant réutilisable sera développé pour afficher et gérer les narratives. Ce composant sera conçu de manière centralisée pour fonctionner avec les deux types de sources (matrices de solutions et CVPs), et sera intégré aux pages de détails respectives.

**Architecture du composant centralisé :**

```mermaid
graph TD
    NarrativeBlock[Composant Narrative Centralisé] --> SourceDetection[Détection du Type de Source]
    SourceDetection --> SolutionMatrixMode[Mode Solution Matrix]
    SourceDetection --> CVPMode[Mode CVP]
    
    NarrativeBlock --> GenerateButton[Bouton Générer]
    NarrativeBlock --> VersionSelector[Sélecteur de Version]
    NarrativeBlock --> NarrativeDisplay[Affichage du Narrative]
    NarrativeBlock --> ActionButtons[Boutons d'Action]
    ActionButtons --> EditButton[Modifier]
    ActionButtons --> DeleteButton[Supprimer]
    ActionButtons --> DownloadButton[Télécharger DOCX]
```

**Propriétés du composant centralisé :**
- `sourceType`: 'solution-matrix' | 'cvp' - Détermine le type de source
- `sourceId`: string - ID de la matrice de solutions ou du CVP
- `sourceName`: string - Nom de la source pour l'affichage
- `onNarrativeGenerated`: callback - Fonction appelée après génération
- `onNarrativeUpdated`: callback - Fonction appelée après modification
- `onNarrativeDeleted`: callback - Fonction appelée après suppression

Cette approche permet :
- Une seule implémentation du composant
- Une maintenance simplifiée
- Une cohérence d'interface entre les deux types de sources
- Une extensibilité future pour d'autres types de sources

#### 2.2 Page d'Édition de Narrative

Une nouvelle page sera créée pour l'édition des narratives :

```mermaid
graph TD
    EditPage[Page d'Édition] --> MarkdownEditor[Éditeur Markdown]
    EditPage --> PreviewPane[Aperçu en temps réel]
    EditPage --> SaveButton[Bouton Sauvegarder]
    EditPage --> CancelButton[Bouton Annuler]
```

#### 2.3 Service d'Export DOCX

Deux options sont envisagées pour la conversion du contenu Markdown en document DOCX :

**Option 1 : Conversion côté frontend (recommandée)**
- Utilisation de la bibliothèque `docx` (https://github.com/dolanmiu/docx) pour la génération de documents
- Avantages :
  - Réduction de la charge sur le backend
  - Pas de latence réseau pour le téléchargement
  - Traitement immédiat sans appel API supplémentaire
- Inconvénients :
  - Augmentation de la taille du bundle JavaScript
  - Complexité potentielle pour maintenir la cohérence des styles

**Option 2 : Conversion côté backend**
- Utilisation de la bibliothèque `pandoc` ou `mammoth.js` sur le serveur
- Avantages :
  - Meilleure cohérence des styles
  - Réduction de la charge sur le navigateur client
  - Possibilité d'utiliser des outils plus puissants côté serveur
- Inconvénients :
  - Nécessite un endpoint API supplémentaire
  - Augmentation de la charge sur le backend
  - Latence réseau pour le téléchargement

Pour les deux options, les exigences suivantes s'appliquent :
- Application des styles cohérents avec l'identité visuelle
- Configuration de la mise en page (marges étroites, police Calibri 11)
- Préservation de la structure et du formatage Markdown

## Modèles de Données

### 1. Modèle de Narrative

```typescript
interface Narrative {
  id: string;
  version: number;
  solutionMatrixId?: string;
  cvpId?: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  isGenerated: boolean;
}
```

### 2. Modèle de Requête de Génération

```typescript
interface GenerateNarrativeRequest {
  solutionMatrixId?: string;
  cvpId?: string;
  userId: string;
}
```

### 3. Modèle de Mise à Jour de Narrative

```typescript
interface UpdateNarrativeRequest {
  id: string;
  content: string;
  userId: string;
}
```

## Gestion des Erreurs

### 1. Erreurs Backend

| Code | Description | Action |
|------|-------------|--------|
| 400 | Données de matrice ou roadmap incomplètes | Informer l'utilisateur que les prérequis ne sont pas remplis |
| 401 | Non autorisé | Rediriger vers la page de connexion |
| 404 | Narrative non trouvé | Afficher message d'erreur approprié |
| 429 | Limite de requêtes Bedrock dépassée | Informer l'utilisateur de réessayer plus tard |
| 500 | Erreur serveur | Journaliser l'erreur et afficher un message générique |

### 2. Erreurs Frontend

- Affichage de messages d'erreur contextuels
- Gestion des états de chargement avec indicateurs visuels
- Validation des formulaires avant soumission
- Confirmation avant actions destructives (suppression)

## Stratégie de Test

### 1. Tests Unitaires

- Tests des services backend de génération et de stockage
- Tests des composants frontend (rendu, interactions)
- Tests des utilitaires de conversion Markdown/DOCX

### 2. Tests d'Intégration

- Tests des flux complets (génération, stockage, récupération)
- Tests d'intégration avec Amazon Bedrock
- Tests de persistance avec DynamoDB

### 3. Tests de Validation

- Vérification de la conformité aux exigences
- Tests de performance (temps de génération, taille des narratives)
- Tests d'accessibilité de l'interface utilisateur

## Considérations de Sécurité

- Validation des entrées utilisateur
- Contrôle d'accès basé sur les rôles
- Sanitisation des sorties pour éviter les injections XSS
- Chiffrement des données sensibles
- Journalisation des actions pour audit

## Dépendances

- Amazon Bedrock pour la génération de contenu
- DynamoDB pour le stockage des narratives
- Bibliothèque docx.js (ou équivalent) pour l'export DOCX
- Éditeur Markdown pour l'interface d'édition
- Bibliothèque de rendu Markdown pour l'affichage