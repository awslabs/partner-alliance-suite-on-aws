# Scripts AWS Partner Alliance Suite

## Vue d'ensemble

Ce répertoire contient tous les scripts utilitaires pour l'application AWS Partner Alliance Suite :

- **Scripts de génération de contenu** : Création de données de démonstration
- **Scripts d'infrastructure** : Configuration et gestion AWS
- **Scripts TypeScript** : Outils de développement modernes

## 📋 Index des Scripts

### 🚀 Scripts TypeScript
- [`generate-frontend-config.ts`](./README_TYPESCRIPT_SCRIPTS.md#1-generate-frontend-configts) - Génération de configuration frontend
- [`create-test-user.ts`](./README_TYPESCRIPT_SCRIPTS.md#2-create-test-userts) - Création d'utilisateurs de test Cognito
- [`clean-retained-resources.ts`](./clean-retained-resources.ts) - Nettoyage des ressources AWS
- [`reload.ts`](./reload.ts) - Rechargement complet de l'infrastructure

### 📊 Scripts de Génération de Données
- [`generate-demo-content-unified.ts`](./generate-demo-content-unified.ts) - Génération complète de données de démonstration
- [`clean-tables-content.ts`](./clean-tables-content.ts) - Nettoyage du contenu des tables

## 🎯 Scripts Recommandés pour le Développement

### Configuration Initiale
```bash
# 1. Rechargement complet (recommandé pour démarrer)
npm run reload

# OU étape par étape :

# 2. Générer la configuration frontend
npm run generate-frontend-config

# 3. Créer un utilisateur de test
npm run create-test-user

# 3. Générer des données de démonstration
npm run generate-demo-content
```

### Nettoyage et Maintenance
```bash
# Nettoyer les ressources AWS retenues
npm run clean-retained-resources

# Nettoyer le contenu des tables
npm run clean-tables-content
```

---

## 📊 Scripts de Génération de Contenu de Démonstration

## Script Principal : `generate-demo-content.ts`

### Description

Le script `generate-demo-content.ts` génère un jeu de données complet et cohérent pour démontrer toutes les fonctionnalités de l'application :

- **113 références clients** avec contacts et détails techniques
- **14 offres packagées** liées aux références clients
- **9 désignations APN** avec statuts et relations
- **2 matrices de solution** avec roadmaps intégrées
- **2 CVP** (Customer Value Propositions)
- **2 analyses Working Backwards** avec post-its connectés
- **8 Business Plans** avec titres et dates réalistes
- **~98 éléments SWOT** répartis dans les 4 catégories (Forces, Faiblesses, Opportunités, Menaces)
- **4 narratives** intégrant les analyses SWOT

### Nouvelles Fonctionnalités (Business Plans & SWOT)

#### Business Plans Générés

Le script crée 8 Business Plans d'exemple avec des titres réalistes :

1. **Expansion Cloud Services Q1 2024**
2. **Stratégie Data Analytics 2024-2025**
3. **Transformation DevOps Enterprise**
4. **Initiative Serverless & Containers**
5. **Programme Security & Compliance**
6. **Roadmap AI/ML Solutions**
7. **Plan Migration Cloud Hybride**
8. **Stratégie IoT & Edge Computing**

#### Éléments SWOT

Chaque Business Plan contient 2-4 éléments par catégorie SWOT :

**Forces (Strengths)**
- Expertise technique AWS
- Portfolio de solutions éprouvées
- Relations partenaires AWS
- Méthodologie éprouvée

**Faiblesses (Weaknesses)**
- Capacité limitée
- Couverture géographique
- Outils internes
- Visibilité marketing

**Opportunités (Opportunities)**
- Croissance du marché cloud
- Émergence de l'IA générative
- Réglementations data
- Transformation digitale

**Menaces (Threats)**
- Concurrence accrue
- Évolution rapide des technologies
- Pénurie de talents
- Dépendance AWS

#### Narratives avec Intégration SWOT

Le script génère des narratives structurés qui intègrent automatiquement :
- Vue d'ensemble du Business Plan
- Analyse détaillée des forces avec plans d'action
- Identification des défis et stratégies de mitigation
- Opportunités de croissance et stratégies d'exploitation
- Gestion des risques et plans de contingence
- Synthèse stratégique et recommandations

### Relations et Cohérence

Le script maintient la cohérence des données en créant des relations logiques :

- **Matrices ↔ Business Plans** : Les 2 premières matrices sont associées aux 2 premiers Business Plans
- **SWOT ↔ Business Plans** : Chaque élément SWOT est lié à un Business Plan spécifique
- **Narratives ↔ Business Plans** : Les narratives intègrent les analyses SWOT des Business Plans
- **Positions réalistes** : Les éléments SWOT ont des positions aléatoires dans la grille (50-450px x, 50-300px y)

## Utilisation

### Mode Normal (avec insertion en base)

```bash
cd cdk
npx ts-node scripts/generate-demo-content.ts
```

### Mode Test (sans insertion en base)

```bash
cd cdk
npx ts-node scripts/generate-demo-content.ts --dry-run
```

### Prérequis

1. **Configuration AWS** : Profil `dev` configuré avec les bonnes permissions
2. **Tables DynamoDB** : Infrastructure déployée avec toutes les tables
3. **Dépendances** : `npm install` exécuté dans le répertoire `cdk`

### Tables DynamoDB Requises

- `CustomerReferences`
- `PackagedOfferings`
- `APNDesignations`
- `SolutionMatrix`
- `CVP`
- `WorkingBackwardsAnalysis`
- `WorkingBackwardsPostIt`
- `BusinessPlans` ⭐ **Nouveau**
- `Swot` ⭐ **Nouveau**
- `Narratives`

## Scripts de Nettoyage

### Script de Nettoyage Complet

Nettoie toutes les tables DynamoDB :

```bash
# Nettoyage avec confirmation
npm run clean-tables-content

# Nettoyage forcé (sans confirmation)
npm run clean-tables-content:force
```

### Script de Nettoyage Spécialisé

Nettoie uniquement les tables Business Plans, SWOT et Narratives :

```bash
# Nettoyage spécialisé avec confirmation
npm run clean-tables-content:business-plan

# Nettoyage spécialisé forcé
npm run clean-tables-content:business-plan:force
```

### Script de Réinitialisation

Combine nettoyage et régénération en une seule opération :

```bash
# Réinitialisation complète Business Plans & SWOT
npm run reset-business-plan-swot

# Mode test (sans modifications)
npm run reset-business-plan-swot:dry-run

# Mode forcé (sans confirmation)
npm run reset-business-plan-swot:force
```

## Script de Diagnostic

### Vérification du Statut des Tables

Affiche l'état de toutes les tables DynamoDB et leur contenu :

```bash
# Vérifier le statut de toutes les tables
npm run check-tables-status
```

**Informations affichées :**
- Existence des tables par catégorie
- Nombre d'éléments par table
- Statistiques globales
- Recommandations d'actions
- Statut spécifique Business Plans & SWOT

## Statistiques Générées

Le script affiche des statistiques détaillées :

### Relations
- Package offerings → Customer references : ~54 liens
- APN designations → Customer references : ~29 liens
- SWOT items → Business Plans : ~98 liens
- Narratives → Business Plans : 4 liens
- Solution Matrices → Business Plans : 2 liens

### Business Plans & SWOT
- Business Plans avec analyse SWOT : 8/8 (100%)
- Business Plans avec narrative : 4/8 (50%)
- Répartition SWOT : Forces (~27), Faiblesses (~23), Opportunités (~22), Menaces (~26)
- Longueur moyenne des narratives : ~4400 caractères

### Working Backwards
- Post-its par question : Customer(8), Problem(8), Big Idea(8), Validation(8), Experience(8)
- Connexions bidirectionnelles : ~26 connexions

### Matrices & Roadmaps
- Cellules totales : 50
- Cellules avec contenu personnalisé : ~29
- Roadmaps générées : 2
- Activités totales : ~31
- Jalons totaux : ~18

## Validation et Qualité

Le script inclut plusieurs mécanismes de validation :

1. **Validation des relations** : Vérification que tous les IDs référencés existent
2. **Correction automatique** : Réparation des liens brisés
3. **Validation finale** : Contrôle de cohérence avant insertion
4. **Gestion d'erreurs** : Arrêt propre en cas de problème
5. **Mode dry-run** : Test sans impact sur la base de données

## Maintenance

### Ajouter de Nouveaux Templates

Pour enrichir les données générées :

1. **Business Plans** : Modifier `businessPlanTemplates` dans `generateBusinessPlans()`
2. **Éléments SWOT** : Étendre `swotTemplates` dans `generateSwotItems()`
3. **Narratives** : Personnaliser `generateSwotBasedNarrativeContent()`

### Modifier les Quantités

Les quantités sont configurables dans la fonction `main()` :

```typescript
const businessPlans = generateBusinessPlans(8); // Nombre de Business Plans
const selectedBusinessPlans = businessPlans.slice(0, 4); // Narratives générés
```

### Personnaliser les Relations

Les associations entre entités peuvent être modifiées dans :
- `generateSolutionMatrices()` pour les liens matrices ↔ business plans
- `generateNarratives()` pour la sélection des business plans avec narratives

## Dépannage

### Erreur "ResourceNotFoundException"

```
ResourceNotFoundException: Requested resource not found
```

**Solution** : Vérifier que toutes les tables DynamoDB sont déployées :

```bash
cd cdk
npm run deploy
```

### Erreur de Compilation TypeScript

**Solution** : Recompiler le projet :

```bash
cd cdk
npm run build
```

### Problème de Permissions AWS

**Solution** : Vérifier la configuration du profil AWS :

```bash
aws configure list --profile dev
```

## Évolutions Futures

### Fonctionnalités Prévues

1. **Export PowerPoint** : Intégration des données SWOT dans les exports
2. **Templates Personnalisés** : Configuration externe des templates
3. **Import/Export** : Sauvegarde et restauration des jeux de données
4. **Validation Avancée** : Règles métier plus sophistiquées

### Optimisations

1. **Performance** : Parallélisation des insertions
2. **Mémoire** : Traitement par chunks pour de gros volumes
3. **Monitoring** : Métriques détaillées de génération
4. **Configuration** : Fichier de configuration externe

---

**Auteur** : Équipe AWS Partner Alliance Suite  
**Version** : 1.0  
**Dernière mise à jour** : Décembre 2024