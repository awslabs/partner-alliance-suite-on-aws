# Correction des Erreurs 403 SWOT - Incohérence des Routes

## Problème Identifié : Incohérence entre Frontend et Backend

### ❌ Routes appelées par le Frontend (INCORRECTES)
```typescript
// SwotService.create()
POST /swot

// SwotService.update()
PUT /swot/{id}

// SwotService.delete()
DELETE /swot/{id}
```

### ✅ Routes définies dans l'API Gateway (CORRECTES)
```typescript
// Création
POST /swot/{businessPlanId}/items

// Mise à jour
PUT /swot/items/{id}

// Suppression
DELETE /swot/items/{id}
```

### 🔍 Routes attendues par le Handler Lambda (CORRECTES)
```typescript
// Handler patterns
if (path.match(/^\/swot\/[^\/]+\/items$/)) {        // POST /swot/{businessPlanId}/items
if (path.match(/^\/swot\/items\/[^\/]+$/)) {        // PUT|DELETE /swot/items/{id}
```

## Cause des Erreurs 403

Les erreurs 403 (Forbidden) étaient causées par le fait que :

1. **Le frontend appelait des routes inexistantes** dans l'API Gateway
2. **API Gateway ne trouvait pas les routes** → Pas d'autorisation Cognito configurée
3. **Résultat : 403 Forbidden** au lieu de 404 Not Found

## Solution Appliquée

### Correction du Service Frontend

**Avant** :
```typescript
static async create(data: CreateSwotItemRequest): Promise<SwotItem> {
  const response = await apiService.post(this.BASE_PATH, data);  // POST /swot
  return response.data;
}

static async update(id: string, data: UpdateSwotItemRequest): Promise<SwotItem> {
  const response = await apiService.put(`${this.BASE_PATH}/${id}`, data);  // PUT /swot/{id}
  return response.data;
}

static async delete(id: string): Promise<void> {
  await apiService.delete(`${this.BASE_PATH}/${id}`);  // DELETE /swot/{id}
}
```

**Après** :
```typescript
static async create(data: CreateSwotItemRequest): Promise<SwotItem> {
  const response = await apiService.post(`${this.BASE_PATH}/${data.businessPlanId}/items`, data);  // POST /swot/{businessPlanId}/items
  return response.data;
}

static async update(id: string, data: UpdateSwotItemRequest): Promise<SwotItem> {
  const response = await apiService.put(`${this.BASE_PATH}/items/${id}`, data);  // PUT /swot/items/{id}
  return response.data;
}

static async delete(id: string): Promise<void> {
  await apiService.delete(`${this.BASE_PATH}/items/${id}`);  // DELETE /swot/items/{id}
}
```

## Vérification de la Cohérence

### ✅ Routes Frontend → API Gateway → Handler

| Opération | Frontend | API Gateway | Handler | Status |
|-----------|----------|-------------|---------|---------|
| **GET** | `/swot/business-plan/{id}` | `/swot/business-plan/{businessPlanId}` | `^\/swot\/business-plan\/[^\/]+$` | ✅ OK |
| **CREATE** | `/swot/{businessPlanId}/items` | `/swot/{businessPlanId}/items` | `^\/swot\/[^\/]+\/items$` | ✅ FIXÉ |
| **UPDATE** | `/swot/items/{id}` | `/swot/items/{id}` | `^\/swot\/items\/[^\/]+$` | ✅ FIXÉ |
| **DELETE** | `/swot/items/{id}` | `/swot/items/{id}` | `^\/swot\/items\/[^\/]+$` | ✅ FIXÉ |

## Tests à Effectuer

### 1. Test de Création
```bash
# Devrait maintenant fonctionner
POST /swot/{businessPlanId}/items
```

### 2. Test de Mise à Jour
```bash
# Devrait maintenant fonctionner
PUT /swot/items/{id}
```

### 3. Test de Suppression
```bash
# Devrait maintenant fonctionner
DELETE /swot/items/{id}
```

## Autres Vérifications Effectuées

### ✅ 1. Routes existent dans la stack
- Routes définies dans `cdk/lib/api-stack.ts` ✅
- Handler implémenté dans `cdk/src/domains/swot/handler.ts` ✅

### ✅ 2. Handler prend en compte les routes
- Patterns regex corrects dans le handler ✅
- Méthodes HTTP supportées ✅

### ✅ 3. Droits IAM
- Authorizer Cognito configuré sur toutes les routes ✅
- `authorizationType: apigateway.AuthorizationType.COGNITO` ✅

## Résultat Attendu

Après cette correction :
- ❌ **Plus d'erreurs 403** sur les appels SWOT
- ✅ **Sauvegarde automatique fonctionnelle**
- ✅ **Création, mise à jour et suppression** d'éléments SWOT
- ✅ **Cohérence complète** entre frontend et backend

## Leçon Apprise

Les erreurs 403 peuvent être causées par :
1. **Problèmes d'authentification** (token invalide, expiré)
2. **Problèmes d'autorisation** (droits IAM insuffisants)
3. **Routes inexistantes** (comme dans ce cas) → API Gateway retourne 403 au lieu de 404

Toujours vérifier la cohérence des routes entre frontend et backend en cas d'erreurs 403 inexpliquées.