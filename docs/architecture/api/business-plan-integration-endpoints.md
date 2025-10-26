# API Endpoints - Intégration Business Plan

## Vue d'ensemble

Cette documentation décrit les endpoints API étendus et nouveaux pour supporter l'intégration des composants Matrix et Roadmap dans les onglets Business Plan.

## Endpoints Solution Matrix

### GET /api/solution-matrices

Récupère les matrices avec support du filtrage par Business Plan.

#### Paramètres de Requête

| Paramètre | Type | Requis | Description |
|-----------|------|--------|-------------|
| `businessPlanId` | string | Non | Filtre par ID de Business Plan |
| `page` | number | Non | Numéro de page (défaut: 1) |
| `limit` | number | Non | Nombre d'éléments par page (défaut: 10) |
| `sort` | string | Non | Champ de tri (défaut: 'updatedAt') |
| `order` | string | Non | Ordre de tri ('asc' ou 'desc', défaut: 'desc') |

#### Exemple de Requête
```http
GET /api/solution-matrices?businessPlanId=bp-123&limit=5
Authorization: Bearer {token}
```

#### Réponse Succès (200)
```json
{
  "data": [
    {
      "id": "matrix-456",
      "name": "Matrice Produits/Marchés",
      "description": "Analyse des opportunités produits-marchés",
      "businessPlanId": "bp-123",
      "status": "published",
      "verticals": ["Produit A", "Produit B"],
      "horizontals": ["Marché 1", "Marché 2"],
      "cells": [
        {
          "id": "cell-1",
          "vertical": "Produit A",
          "horizontal": "Marché 1",
          "content": "Opportunité forte",
          "priority": "high",
          "status": "validated"
        }
      ],
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-20T14:45:00Z",
      "createdBy": "user-789",
      "updatedBy": "user-789"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 5,
    "total": 1,
    "totalPages": 1
  }
}
```

### GET /api/solution-matrices/by-business-plan/{businessPlanId}

Récupère toutes les matrices associées à un Business Plan spécifique.

#### Paramètres de Chemin

| Paramètre | Type | Description |
|-----------|------|-------------|
| `businessPlanId` | string | ID du Business Plan |

#### Exemple de Requête
```http
GET /api/solution-matrices/by-business-plan/bp-123
Authorization: Bearer {token}
```

#### Réponse Succès (200)
```json
{
  "data": [
    {
      "id": "matrix-456",
      "name": "Matrice Produits/Marchés",
      "businessPlanId": "bp-123",
      // ... autres champs
    }
  ],
  "count": 1
}
```

#### Réponse Aucune Donnée (200)
```json
{
  "data": [],
  "count": 0
}
```

### PATCH /api/solution-matrices/{id}/business-plan

Met à jour l'association Business Plan d'une matrice.

#### Paramètres de Chemin

| Paramètre | Type | Description |
|-----------|------|-------------|
| `id` | string | ID de la matrice |

#### Corps de Requête
```json
{
  "businessPlanId": "bp-123"
}
```

#### Exemple de Requête
```http
PATCH /api/solution-matrices/matrix-456/business-plan
Authorization: Bearer {token}
Content-Type: application/json

{
  "businessPlanId": "bp-123"
}
```

#### Réponse Succès (200)
```json
{
  "id": "matrix-456",
  "businessPlanId": "bp-123",
  "updatedAt": "2024-01-20T15:30:00Z"
}
```

### POST /api/solution-matrices

Création d'une matrice avec association Business Plan optionnelle.

#### Corps de Requête
```json
{
  "name": "Nouvelle Matrice",
  "description": "Description de la matrice",
  "businessPlanId": "bp-123",
  "verticals": ["Vertical 1", "Vertical 2"],
  "horizontals": ["Horizontal 1", "Horizontal 2"],
  "cells": []
}
```

#### Réponse Succès (201)
```json
{
  "id": "matrix-789",
  "name": "Nouvelle Matrice",
  "businessPlanId": "bp-123",
  "status": "draft",
  "createdAt": "2024-01-20T16:00:00Z",
  // ... autres champs
}
```

## Endpoints Roadmap

### GET /api/roadmaps

Récupère les roadmaps avec support du filtrage par Business Plan.

#### Paramètres de Requête

| Paramètre | Type | Requis | Description |
|-----------|------|--------|-------------|
| `businessPlanId` | string | Non | Filtre par ID de Business Plan |
| `page` | number | Non | Numéro de page (défaut: 1) |
| `limit` | number | Non | Nombre d'éléments par page (défaut: 10) |

#### Exemple de Requête
```http
GET /api/roadmaps?businessPlanId=bp-123
Authorization: Bearer {token}
```

#### Réponse Succès (200)
```json
{
  "data": [
    {
      "id": "roadmap-456",
      "name": "Roadmap Produit 2024",
      "description": "Planification produit pour l'année 2024",
      "businessPlanId": "bp-123",
      "status": "active",
      "startDate": "2024-01-01",
      "endDate": "2024-12-31",
      "workstreams": [
        {
          "id": "ws-1",
          "name": "Développement Core",
          "color": "#3B82F6",
          "activities": [
            {
              "id": "act-1",
              "name": "Architecture v2",
              "startQuarter": "Q1 2024",
              "endQuarter": "Q2 2024",
              "status": "in-progress",
              "description": "Refonte de l'architecture"
            }
          ],
          "milestones": [
            {
              "id": "mil-1",
              "name": "Release v2.0",
              "quarter": "Q2 2024",
              "status": "planned",
              "description": "Sortie majeure v2.0"
            }
          ]
        }
      ],
      "createdAt": "2024-01-10T09:00:00Z",
      "updatedAt": "2024-01-18T11:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

### GET /api/roadmaps/by-business-plan/{businessPlanId}

Récupère toutes les roadmaps associées à un Business Plan spécifique.

#### Exemple de Requête
```http
GET /api/roadmaps/by-business-plan/bp-123
Authorization: Bearer {token}
```

#### Réponse Succès (200)
```json
{
  "data": [
    {
      "id": "roadmap-456",
      "name": "Roadmap Produit 2024",
      "businessPlanId": "bp-123",
      // ... autres champs
    }
  ],
  "count": 1
}
```

### PATCH /api/roadmaps/{id}/business-plan

Met à jour l'association Business Plan d'une roadmap.

#### Corps de Requête
```json
{
  "businessPlanId": "bp-123"
}
```

#### Réponse Succès (200)
```json
{
  "id": "roadmap-456",
  "businessPlanId": "bp-123",
  "updatedAt": "2024-01-20T15:45:00Z"
}
```

## Endpoints Business Plan

### GET /api/business-plans/{id}/completion

Récupère les indicateurs de completion d'un Business Plan.

#### Exemple de Requête
```http
GET /api/business-plans/bp-123/completion
Authorization: Bearer {token}
```

#### Réponse Succès (200)
```json
{
  "businessPlanId": "bp-123",
  "completion": {
    "overall": 75,
    "sections": {
      "swot": {
        "completed": true,
        "percentage": 100,
        "itemCount": 12
      },
      "matrix": {
        "completed": true,
        "percentage": 100,
        "itemCount": 1,
        "items": [
          {
            "id": "matrix-456",
            "name": "Matrice Produits/Marchés"
          }
        ]
      },
      "roadmap": {
        "completed": false,
        "percentage": 0,
        "itemCount": 0,
        "items": []
      }
    }
  },
  "lastUpdated": "2024-01-20T16:00:00Z"
}
```

### POST /api/business-plans/{id}/invalidate-cache

Invalide le cache des données associées à un Business Plan.

#### Exemple de Requête
```http
POST /api/business-plans/bp-123/invalidate-cache
Authorization: Bearer {token}
```

#### Réponse Succès (200)
```json
{
  "message": "Cache invalidated successfully",
  "businessPlanId": "bp-123",
  "timestamp": "2024-01-20T16:15:00Z"
}
```

## Gestion des Erreurs

### Codes d'Erreur Standards

| Code | Description | Action Recommandée |
|------|-------------|-------------------|
| 400 | Requête invalide | Vérifier les paramètres |
| 401 | Non authentifié | Renouveler le token |
| 403 | Accès interdit | Vérifier les permissions |
| 404 | Ressource non trouvée | Proposer la création |
| 409 | Conflit de données | Résoudre le conflit |
| 429 | Trop de requêtes | Implémenter rate limiting |
| 500 | Erreur serveur | Retry avec backoff |

### Format des Erreurs

```json
{
  "error": {
    "code": "BUSINESS_PLAN_NOT_FOUND",
    "message": "Business Plan not found",
    "details": {
      "businessPlanId": "bp-123",
      "timestamp": "2024-01-20T16:20:00Z"
    },
    "userMessage": "Le Business Plan demandé n'existe pas ou vous n'y avez pas accès."
  }
}
```

## Authentification et Autorisation

### Headers Requis

```http
Authorization: Bearer {jwt_token}
Content-Type: application/json
X-Request-ID: {unique_request_id}
```

### Permissions

| Endpoint | Permission Requise |
|----------|-------------------|
| GET matrices/roadmaps | `business-plan:read` |
| POST matrices/roadmaps | `business-plan:write` |
| PATCH associations | `business-plan:write` |
| GET completion | `business-plan:read` |
| POST invalidate-cache | `business-plan:admin` |

## Rate Limiting

### Limites par Endpoint

| Endpoint | Limite | Fenêtre |
|----------|--------|---------|
| GET endpoints | 100 req/min | Par utilisateur |
| POST/PATCH endpoints | 30 req/min | Par utilisateur |
| Cache invalidation | 5 req/min | Par utilisateur |

### Headers de Rate Limiting

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642694400
```

## Versioning

### Version Actuelle
- **Version** : v1
- **Base URL** : `/api/v1`
- **Compatibilité** : Rétrocompatible avec v1.0

### Évolutions Prévues
- **v1.1** : Support WebSocket pour temps réel
- **v1.2** : Endpoints de synchronisation
- **v2.0** : Refonte complète avec GraphQL

## Monitoring et Métriques

### Métriques Collectées
- **Latence** : Temps de réponse par endpoint
- **Throughput** : Nombre de requêtes par seconde
- **Erreurs** : Taux d'erreur par type
- **Cache** : Taux de hit/miss du cache

### Alertes
- Latence > 2 secondes
- Taux d'erreur > 5%
- Taux de cache miss > 20%

## Exemples d'Intégration

### JavaScript/TypeScript

```typescript
class BusinessPlanAPI {
  private baseURL = '/api/v1';
  private token: string;

  async getMatricesByBusinessPlan(businessPlanId: string) {
    const response = await fetch(
      `${this.baseURL}/solution-matrices/by-business-plan/${businessPlanId}`,
      {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return response.json();
  }

  async createMatrixForBusinessPlan(businessPlanId: string, matrixData: any) {
    const response = await fetch(`${this.baseURL}/solution-matrices`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...matrixData,
        businessPlanId
      })
    });
    
    return response.json();
  }
}
```

### Gestion d'Erreurs

```typescript
async function handleAPICall<T>(apiCall: () => Promise<T>): Promise<T> {
  try {
    return await apiCall();
  } catch (error) {
    if (error.status === 404) {
      // Proposer la création
      throw new NotFoundError('Ressource non trouvée');
    } else if (error.status === 403) {
      // Rediriger vers authentification
      throw new ForbiddenError('Accès non autorisé');
    } else if (error.status >= 500) {
      // Retry avec backoff
      throw new ServerError('Erreur serveur temporaire');
    }
    throw error;
  }
}
```