# Script Unifié de Génération de Données de Démonstration

## Vue d'ensemble

Le script de génération de données de démonstration a été unifié et modularisé pour une meilleure maintenabilité. Il respecte l'ordre des dépendances entre les différents types de contenus.

## Architecture Modulaire

Le script principal (`generate-demo-content-unified.ts`) utilise des modules spécialisés dans le répertoire `demo-generation/` :

- `config.ts` : Configuration AWS et utilitaires de base
- `data-templates.ts` : Templates et données de référence
- `wave1-base-data.ts` : Génération des données de base (clients, offres, APN)
- `wave2-business-plans.ts` : Génération des Business Plans
- `wave3-bp-dependent.ts` : Génération des contenus dépendants des BP (SWOT, matrices, narratives)
- `wave4-cvp.ts` : Génération des CVP et Working Backwards
- `validation-utils.ts` : Validation et insertion DynamoDB

## Ordre de Génération (Vagues)

### 🌊 PREMIÈRE VAGUE - Données de base
**Objectif** : Créer les données fondamentales sans dépendances

1. **CustomerReferences** (113 éléments)
   - Références clients de base
   - Aucune dépendance

2. **PackagedOfferings** (14 éléments)  
   - Offres packagées
   - Dépend de : `CustomerReferences`

3. **APNDesignations** (9 éléments)
   - Désignations APN
   - Dépend de : `CustomerReferences`, `PackagedOfferings`

### 🌊 DEUXIÈME VAGUE - Business Plans
**Objectif** : Créer les business plans indépendants

4. **BusinessPlans** (8 éléments)
   - Business plans stratégiques
   - Aucune dépendance (indépendants des autres contenus)

### 🌊 TROISIÈME VAGUE - Contenus dépendants des BP
**Objectif** : Créer les contenus qui nécessitent un Business Plan

5. **SwotItems** (100 éléments)
   - Éléments d'analyse SWOT
   - Dépend de : `BusinessPlans`

6. **SolutionMatrix** (8 éléments)
   - Matrices de solution avec roadmaps
   - Dépend de : `BusinessPlans`, `CustomerReferences`, `PackagedOfferings`

7. **Narratives** (8 éléments)
   - Narratives intégrés
   - Dépend de : `BusinessPlans`, `SwotItems`

### 🌊 QUATRIÈME VAGUE - CVP (dernière vague)
**Objectif** : Créer les propositions de valeur client

8. **CVP** (2 éléments)
   - Customer Value Propositions
   - Dépend de : `PackagedOfferings`

9. **WorkingBackwardsAnalysis** (2 éléments)
   - Analyses Working Backwards
   - Dépend de : `CVP`

10. **WorkingBackwardsPostIts** (40 éléments)
    - Post-its Working Backwards
    - Dépend de : `WorkingBackwardsAnalysis`

## Scripts Disponibles

### Scripts Disponibles

```bash
# Génération complète des données de démonstration
npm run generate-demo-content

# Génération en mode test (sans modification de la base)
npm run generate-demo-content:dry-run

# Validation de l'ordre des dépendances
npm run validate-demo-dependencies

# Scripts de maintenance
npm run check-tables-status              # Vérification de l'état des tables
npm run clean-tables-content:force       # Nettoyage complet des tables
npm run clean-tables-content:business-plan:force  # Nettoyage des Business Plans uniquement
```

## Cohérence des Données

### Garanties de Cohérence

1. **Relations référentielles** : Tous les IDs référencés existent
2. **Ordre de création** : Les dépendances sont respectées
3. **Intégrité des données** : Validation automatique après génération

### Validation Automatique

Le script principal inclut :
- Validation des références entre entités
- Correction automatique des incohérences mineures
- Arrêt en cas d'erreur critique

## Utilisation Recommandée

### Pour les Tests Manuels
```bash
# Génération complète pour tests
npm run generate-demo-content
```

### Pour le Développement
```bash
# Test sans modification de la base
npm run generate-demo-content:dry-run
```

### Pour le Débogage
```bash
# Vérifier l'état des tables
npm run check-tables-status

# Nettoyer et regénérer
npm run clean-tables-content:force
npm run generate-demo-content
```

## Architecture des Dépendances

```
VAGUE 1: CustomerReferences → PackagedOfferings → APNDesignations
         ↓
VAGUE 2: BusinessPlans
         ↓
VAGUE 3: SwotItems → SolutionMatrix → Narratives
         ↓
VAGUE 4: CVP → WorkingBackwardsAnalysis → WorkingBackwardsPostIts
```

## Notes Importantes

- ⚠️ **Ordre critique** : Ne pas modifier l'ordre de génération sans valider les dépendances
- 🔄 **Cohérence garantie** : Les données sont toujours cohérentes après génération
- 🧪 **Mode test** : Utilisez `--dry-run` pour tester sans modifier la base
- 🚀 **Performance** : La génération complète prend environ 30-60 secondes