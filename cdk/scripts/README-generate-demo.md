# Script de Génération de Données de Démonstration

## Vue d'Ensemble

Le script `generate-demo-content.ts` génère **TOUTES** les données de démonstration nécessaires pour l'application en une seule commande.

## Usage

```bash
cd cdk
npm run generate-demo-content
```

## Données Générées

Le script génère les données dans l'ordre des dépendances :

### VAGUE 0 : Entreprise
- **1 entreprise** : TechnoSolutions France (contexte global)
  - Secteur : Technologies de l'information
  - Taille : PME
  - CA : 12,500,000€
  - Employés : 85

### VAGUE 1 : Données de Base
- **113 références clients**
- **14 package offerings** (liés aux références clients)
- **9 APN designations** (liés aux références et offerings)

### VAGUE 2 : Business Plans
- **8 Business Plans** complets

### VAGUE 3 : Contenus Dépendants
- **~85 éléments SWOT** (liés aux Business Plans)
- **8 matrices de solution** (liées aux Business Plans)
- **0 narratives** (génération automatique désactivée)

### VAGUE 4 : CVP et Working Backwards
- **2 CVP** (Customer Value Propositions)
- **2 analyses Working Backwards** (liées aux CVP)
- **~40 post-its Working Backwards** (liés aux analyses)

## Relations Créées

- Package offerings → Références clients : ~47 liens
- APN designations → Références clients : ~27 liens
- CVP → Package offerings : 2 liens
- SWOT → Business Plans : ~85 liens
- Matrices → Business Plans : 8 liens

## Prérequis

1. **Authentification AWS** : Profil `dev` configuré
2. **Tables DynamoDB** : Déployées via `npm run deploy`
3. **Permissions** : Accès en écriture aux tables DynamoDB

## Gestion des Erreurs

### Tables Manquantes
Si une table n'existe pas, elle est **ignorée gracieusement** :
```
⚠️  Table Narratives n'existe pas - ignorée gracieusement
```

### Authentification
Si l'authentification AWS échoue :
```
⚠️  Problème d'authentification AWS détecté.
   Authentifiez-vous d'abord : mwinit -o
```

## Nettoyage

Pour supprimer toutes les données avant de régénérer :

```bash
npm run clean-tables-content
```

## Architecture

### Format DynamoDB

La table **Enterprise** utilise un pattern single-table avec :
- `PK = USER#demo-user`
- `SK = ENTERPRISE`
- `GSI1PK = ENTERPRISE`
- `GSI1SK = USER#demo-user`

Les autres tables utilisent `id` comme clé primaire.

### Validation

Le script valide automatiquement :
- ✅ Cohérence des références entre entités
- ✅ Intégrité des données générées
- ✅ Correction automatique des liens invalides

## Simplifications

### Changements par rapport à l'ancien système

1. **UN SEUL script** : Plus de `generate-demo-content-unified` ni `generate-enterprise-demo`
2. **PAS de dry-run** : Le script insère toujours les données
3. **Entreprise intégrée** : Plus besoin de script séparé pour l'entreprise
4. **Simplicité** : Une seule commande pour tout générer

### Scripts Supprimés

- ❌ `generate-demo-content-unified.ts` (fusionné)
- ❌ `generate-enterprise-demo.ts` (fusionné)
- ❌ Options `--dry-run` (supprimées)
- ❌ Options `--variant` (supprimées)

## Workflow Complet

```bash
# 1. Nettoyer les données existantes
npm run clean-tables-content

# 2. Générer les nouvelles données
npm run generate-demo-content

# 3. Vérifier dans l'application
# Les données sont immédiatement disponibles
```

## Statistiques Typiques

```
📈 RÉSUMÉ:
   • 1 entreprise (TechnoSolutions France)
   • 113 références clients
   • 14 package offerings
   • 9 APN designations
   • 8 Business Plans
   • 85 éléments SWOT
   • 8 matrices de solution
   • 0 narratives
   • 2 CVP
   • 44 post-its Working Backwards

🔗 RELATIONS:
   • Package offerings → Références: 47 liens
   • APN designations → Références: 27 liens
   • CVP → Package offerings: 2 liens
   • SWOT → Business Plans: 85 liens
   • Matrices → Business Plans: 8 liens
```

## Support

En cas de problème :
1. Vérifier l'authentification AWS : `aws configure list`
2. Vérifier les tables : `aws dynamodb list-tables --profile dev`
3. Consulter les logs d'erreur dans la sortie du script
