# Modules de Génération de Données de Démonstration

Ce répertoire contient les modules organisés pour la génération de données de démonstration.

## Structure des Modules

### `config.ts`
Configuration AWS, utilitaires de base et constantes partagées :
- Configuration DynamoDB
- Fonctions utilitaires (generateId, randomChoice, etc.)
- Noms des tables

### `data-templates.ts`
Templates et données de référence pour la génération :
- Listes de données (industries, régions, services AWS, etc.)
- Templates d'offres packagées
- Templates de désignations APN

### `wave1-base-data.ts`
**PREMIÈRE VAGUE** - Génération des données de base sans dépendances :
- `generateCustomerReferences()` - 113 références clients
- `generatePackagedOfferings()` - 14 offres packagées (dépendent des clients)
- `generateAPNDesignations()` - 9 désignations APN (dépendent des clients et offres)

### `wave2-business-plans.ts`
**DEUXIÈME VAGUE** - Génération des Business Plans :
- `generateBusinessPlans()` - 8 business plans indépendants

### `wave3-bp-dependent.ts`
**TROISIÈME VAGUE** - Génération des contenus dépendants des Business Plans :
- `generateSwotItems()` - Éléments SWOT liés aux BP
- `generateSolutionMatrices()` - Matrices de solution avec roadmaps liées aux BP
- `generateNarratives()` - Narratives intégrant les analyses SWOT

### `wave4-cvp.ts`
**QUATRIÈME VAGUE** - Génération des CVP (dernière vague) :
- `generateCVPs()` - Customer Value Propositions liées aux offres
- `generateWorkingBackwardsAnalyses()` - Analyses Working Backwards liées aux CVP
- `generateWorkingBackwardsPostIts()` - Post-its Working Backwards liés aux analyses

### `validation-utils.ts`
Utilitaires de validation et d'insertion DynamoDB :
- `validateAndFixData()` - Validation et correction des références
- `validateDataIntegrity()` - Validation finale de l'intégrité
- `batchInsert()` - Insertion par batch dans DynamoDB

## Ordre des Dépendances

```
VAGUE 1: CustomerReferences → PackagedOfferings → APNDesignations
         ↓
VAGUE 2: BusinessPlans
         ↓
VAGUE 3: SwotItems → SolutionMatrix → Narratives
         ↓
VAGUE 4: CVP → WorkingBackwardsAnalysis → WorkingBackwardsPostIts
```

## Utilisation

Les modules sont utilisés par le script principal `generate-demo-content-unified.ts` qui :

1. Importe tous les modules nécessaires
2. Exécute la génération dans l'ordre des vagues
3. Valide la cohérence des données
4. Insère les données dans DynamoDB

## Avantages de cette Architecture

- **Modularité** : Chaque vague est dans son propre module
- **Maintenabilité** : Code organisé et facile à modifier
- **Réutilisabilité** : Modules peuvent être utilisés indépendamment
- **Testabilité** : Chaque module peut être testé séparément
- **Lisibilité** : Structure claire et documentée
- **Évolutivité** : Facile d'ajouter de nouveaux types de données