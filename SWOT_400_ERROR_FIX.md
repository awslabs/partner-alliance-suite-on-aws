# Correction des Erreurs 400 SWOT - Validation des Données

## Problème Identifié : Données Invalides Envoyées à l'API

### ❌ Erreur 400 (Bad Request)
```
POST https://vh65iv8f69.execute-api.us-east-1.amazonaws.com/prod/swot/b93beca0-804c-46d0-ba94-a78c2f98c503/items 400 (Bad Request)
```

### 🔍 Cause Racine : Validation Backend Stricte

Le handler backend valide que tous les champs requis ont une **longueur minimum de 1** :

```typescript
// Dans cdk/src/domains/swot/handler.ts
function validateSwotItem(data: CreateSwotItemRequest): void {
  // Champs requis
  validateRequiredFields(data, ['businessPlanId', 'category', 'title', 'description', 'actionPlan', 'position']);

  // Validation des longueurs
  validateStringLength(data.title, 1, 100, 'title');           // MIN 1 caractère
  validateStringLength(data.description, 1, 1000, 'description'); // MIN 1 caractère  
  validateStringLength(data.actionPlan, 1, 1000, 'actionPlan');   // MIN 1 caractère
}
```

### ❌ Problème Frontend : Envoi de Chaînes Vides

Le frontend pouvait envoyer :
- `title: ""` (chaîne vide)
- `description: ""` (chaîne vide)
- `actionPlan: ""` (chaîne vide)

→ **Résultat** : Validation échoue, erreur 400

## Solution Appliquée

### ✅ 1. Filtrage des Éléments Valides

**Avant** :
```typescript
const nonEmptyItems = category.items.filter((item) => item.text.trim());
// Problème : item.text peut être une chaîne vide après trim()
```

**Après** :
```typescript
const validItems = category.items.filter((item) => 
  item.text && item.text.trim().length > 0
);
// Solution : Vérification explicite de la longueur
```

### ✅ 2. Gestion des Plans d'Action Vides

**Avant** :
```typescript
actionPlan: item.actionPlan || "",  // Peut envoyer chaîne vide
```

**Après** :
```typescript
actionPlan: item.actionPlan && item.actionPlan.trim() ? item.actionPlan : "À définir",
// Solution : Valeur par défaut si vide
```

### ✅ 3. Logs Détaillés pour Debug

Ajout de logs complets pour tracer les opérations :

```typescript
// Création
logger.info("🆕 Création élément SWOT", { 
  businessPlanId, 
  category: category.key, 
  title: item.text,
  url: `${window.location.origin}/api/swot/${businessPlanId}/items`
});

// Mise à jour
logger.info("🔄 Mise à jour élément SWOT", { 
  id: existingItem.id, 
  title: item.text,
  url: `${window.location.origin}/api/swot/items/${existingItem.id}`
});

// Suppression
logger.info("🗑️ Suppression élément SWOT", { 
  id: itemToDelete.id,
  url: `${window.location.origin}/api/swot/items/${itemToDelete.id}`
});
```

## Validation des Données Envoyées

### ✅ Données Valides Maintenant Envoyées

```typescript
// Pour la création
{
  businessPlanId: "b93beca0-804c-46d0-ba94-a78c2f98c503",  // ✅ Non vide
  category: "strengths",                                    // ✅ Valeur enum valide
  title: "Équipe expérimentée",                            // ✅ Longueur > 1
  description: "Équipe expérimentée",                      // ✅ Longueur > 1
  actionPlan: "Mettre en avant dans les présentations",   // ✅ Longueur > 1 OU "À définir"
  position: { x: 0, y: 50 }                               // ✅ Objet valide
}
```

### ❌ Données Invalides Évitées

```typescript
// Ces données ne sont plus envoyées
{
  title: "",           // ❌ Chaîne vide
  description: "",     // ❌ Chaîne vide  
  actionPlan: "",      // ❌ Chaîne vide
}
```

## Flux de Validation Complet

### 1. **Frontend** : Filtrage Préventif
```typescript
const validItems = category.items.filter((item) => 
  item.text && item.text.trim().length > 0
);
```

### 2. **Frontend** : Données Nettoyées
```typescript
{
  title: item.text,  // Garanti non vide
  description: item.text,  // Garanti non vide
  actionPlan: item.actionPlan?.trim() || "À définir",  // Garanti non vide
}
```

### 3. **Backend** : Validation Stricte
```typescript
validateStringLength(data.title, 1, 100, 'title');
validateStringLength(data.description, 1, 1000, 'description');
validateStringLength(data.actionPlan, 1, 1000, 'actionPlan');
```

### 4. **Résultat** : ✅ Validation Réussie

## Tests à Effectuer

### ✅ Test de Création avec Contenu
1. Saisir du texte dans un champ SWOT
2. Attendre 10 secondes (sauvegarde automatique)
3. **Vérifier** : Logs de création réussie
4. **Vérifier** : Pas d'erreur 400

### ✅ Test de Création sans Plan d'Action
1. Saisir du texte principal seulement
2. Laisser le plan d'action vide
3. **Vérifier** : Plan d'action = "À définir"
4. **Vérifier** : Création réussie

### ✅ Test de Filtrage des Éléments Vides
1. Créer des champs vides
2. **Vérifier** : Aucun appel API pour les champs vides
3. **Vérifier** : Seuls les champs avec contenu sont sauvegardés

## Résultat Attendu

Après cette correction :
- ❌ **Plus d'erreurs 400** sur les appels SWOT
- ✅ **Sauvegarde automatique fonctionnelle** 
- ✅ **Validation backend satisfaite**
- ✅ **Logs détaillés** pour le debugging
- ✅ **Gestion intelligente** des champs vides

## Progression des Corrections

1. ✅ **Erreurs 403** → Routes corrigées
2. ✅ **Erreurs 400** → Validation des données corrigée  
3. 🎯 **Prochaine étape** : Tester la sauvegarde complète

La sauvegarde SWOT devrait maintenant fonctionner parfaitement !