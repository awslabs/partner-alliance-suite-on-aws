# Guide d'Utilisation des Scripts de Démonstration

## Scripts Disponibles

### 1. Scripts de Nettoyage

#### Nettoyage Complet
Nettoie toutes les tables DynamoDB.

```bash
# Nettoyage avec confirmation interactive
npm run clean-tables-content

# Nettoyage forcé (sans confirmation)
npm run clean-tables-content:force
```

#### Nettoyage Spécialisé Business Plans & SWOT
Nettoie uniquement les tables Business Plans, SWOT et Narratives.

```bash
# Nettoyage spécialisé avec confirmation
npm run clean-tables-content:business-plan

# Nettoyage spécialisé forcé
npm run clean-tables-content:business-plan:force
```

#### Réinitialisation Complète
Combine nettoyage et régénération des données Business Plans & SWOT.

```bash
# Réinitialisation avec confirmation
npm run reset-business-plan-swot

# Mode test (sans modifications)
npm run reset-business-plan-swot:dry-run

# Mode forcé (sans confirmation)
npm run reset-business-plan-swot:force
```

### Diagnostic et Vérification
Vérifie l'état des tables et fournit des recommandations.

```bash
# Vérifier le statut de toutes les tables
npm run check-tables-status
```

### 2. Script Principal - Génération Complète

Génère toutes les données de démonstration (références clients, offres, APN, matrices, CVP, Working Backwards, Business Plans, SWOT, narratives).

```bash
# Génération complète avec insertion en base
npm run generate-demo-content

# Mode test (sans insertion en base)
npm run generate-demo-content:dry-run
```

**Données générées :**
- 113 références clients
- 14 offres packagées
- 9 désignations APN
- 2 matrices de solution avec roadmaps
- 2 CVP et analyses Working Backwards
- 8 Business Plans
- ~98 éléments SWOT
- 4 narratives avec intégration SWOT

### 3. Script Spécialisé - Business Plans et SWOT

Génère uniquement les données Business Plans, SWOT et narratives associés.

```bash
# Génération Business Plans + SWOT avec insertion en base
npm run generate-business-plan-swot

# Mode test (sans insertion en base)
npm run generate-business-plan-swot:dry-run

# Avec nettoyage préalable des données existantes
npm run generate-business-plan-swot:clean
```

**Données générées :**
- 10 Business Plans
- ~111 éléments SWOT (2-4 par catégorie par Business Plan)
- 10 narratives avec intégration SWOT complète

## Cas d'Usage

### Développement Initial
```bash
# Premier déploiement - générer toutes les données
npm run generate-demo-content
```

### Test des Fonctionnalités SWOT
```bash
# Tester uniquement les nouvelles fonctionnalités
npm run generate-business-plan-swot:dry-run
```

### Mise à Jour des Données SWOT
```bash
# Remplacer les données Business Plans/SWOT existantes
npm run generate-business-plan-swot:clean
```

### Validation Avant Déploiement
```bash
# Vérifier la génération sans impact sur la base
npm run generate-demo-content:dry-run
```

## Prérequis

### Configuration AWS
```bash
# Vérifier la configuration du profil dev
aws configure list --profile dev

# Configurer si nécessaire
aws configure --profile dev
```

### Infrastructure Déployée
```bash
# Déployer l'infrastructure avec les nouvelles tables
npm run deploy
```

### Tables DynamoDB Requises
- `CustomerReferences`
- `PackagedOfferings` 
- `APNDesignations`
- `SolutionMatrix`
- `CVP`
- `WorkingBackwardsAnalysis`
- `WorkingBackwardsPostIt`
- `BusinessPlans` ⭐
- `Swot` ⭐
- `Narratives`

## Résolution de Problèmes

### Erreur "ResourceNotFoundException"
```
ResourceNotFoundException: Requested resource not found
```

**Cause :** Table DynamoDB manquante  
**Solution :**
```bash
npm run deploy
```

### Erreur de Compilation
```
error TS2307: Cannot find module
```

**Cause :** Dépendances manquantes ou code non compilé  
**Solution :**
```bash
npm install
npm run build
```

### Erreur de Permissions AWS
```
UnauthorizedOperation: You are not authorized to perform this operation
```

**Cause :** Profil AWS mal configuré ou permissions insuffisantes  
**Solution :**
```bash
aws configure --profile dev
# Vérifier les permissions DynamoDB
```

### Données Incohérentes
```
❌ Les données ne sont pas cohérentes après correction
```

**Cause :** Problème dans la génération des relations  
**Solution :**
```bash
# Utiliser le mode dry-run pour diagnostiquer
npm run generate-demo-content:dry-run
```

## Personnalisation

### Modifier les Quantités
Dans `generate-demo-content.ts` :
```typescript
const businessPlans = generateBusinessPlans(8); // Changer le nombre
```

Dans `generate-business-plan-swot-only.ts` :
```typescript
const businessPlans = generateBusinessPlans(10); // Changer le nombre
```

### Ajouter des Templates
Modifier les tableaux `businessPlanTemplates` et `swotTemplates` dans les fonctions de génération.

### Personnaliser les Narratives
Modifier la fonction `generateSwotBasedNarrativeContent()` pour changer le format des narratives.

## Monitoring et Logs

### Logs Détaillés
Les scripts affichent des logs détaillés :
- ✅ Succès des opérations
- ❌ Erreurs avec détails
- 📊 Statistiques de génération
- 🔗 Relations créées

### Validation des Données
Chaque script inclut :
- Validation des relations entre entités
- Correction automatique des liens brisés
- Vérification de cohérence finale
- Statistiques détaillées

## Bonnes Pratiques

### Avant Déploiement
1. Tester en mode dry-run
2. Vérifier les logs pour les erreurs
3. Valider les statistiques générées

### En Production
1. Sauvegarder les données existantes
2. Utiliser le mode clean avec précaution
3. Monitorer les performances DynamoDB

### Développement
1. Utiliser le script spécialisé pour les tests SWOT
2. Mode dry-run pour les validations rapides
3. Nettoyer régulièrement les données de test

---

**Dernière mise à jour :** Décembre 2024  
**Version :** 1.0